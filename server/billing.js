import { Router } from 'express';
import Stripe from 'stripe';
import { assert, audit, demo, duplicate, id, now, notify, origin, throttle } from './db.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';
import { role } from './auth.js';
import {findInstructorCourse, instructorCourseIds, instructorPayments, withPayingStudents} from './instructor-courses.js';
import { enrollment } from './learning.js';
import { stripeCheckoutConfigured, stripeCheckoutMode } from './payment-config.js';

import { guardLegacyCourse, guardLegacyOrder, guardLegacyProviderObject } from './tenancy/legacy-boundary.js';
import { ownHistoryDb } from './tenancy/own-reads.js';
const stripe = () => {
  assert(stripeCheckoutConfigured(), 503, 'Paid checkout is not configured yet.');
  return new Stripe(process.env.STRIPE_SECRET_KEY.trim());
};
export const billing = Router();
export async function courseCheckout(req, res, {provider = stripe} = {}) {
  await guardLegacyCourse(req.params.courseId);
  await throttle('checkout:' + req.user._id, 15, 60000);
  const stripeLivemode = stripeCheckoutMode() === 'live';
  const course = await db('courses').findOne({ _id: req.params.courseId, status: 'published' });
  assert(course?.price > 0 && course.demoOnly !== true, 404, 'Paid course not found.');
  const client = provider();
  const access = await db('enrollments').findOne({ userId: req.user._id, courseId: course._id, ...(!demo() && { source: { $ne: 'demo' } }) });
  assert(!access, 409, 'You already have an enrollment record. Contact support if access was revoked.');
  const key = { userId: req.user._id, courseId: course._id, status: 'pending' };
  let order = await db('orders').findOne(key);
  if (order?.stripeSessionId) {
    const previous = await client.checkout.sessions.retrieve(order.stripeSessionId);
    assert(previous.livemode === stripeLivemode, 409, 'This order belongs to a different payment environment.');
    if (previous.status === 'open') return res.json({ url: previous.url });
    assert(previous.status === 'expired', 409, 'This payment is already being verified.');
    await db('orders').updateOne({ _id: order._id, status: 'pending' }, { $set: { status: 'expired', updatedAt: now() } });
    order = null;
  }
  if (!order) {
    try {
      order = await db('orders').findOneAndUpdate(key, { $setOnInsert: {
        _id: id(), instructorId:course.instructorId??course.ownerId, amount: course.price, currency: course.currency, title: course.title, stripeLivemode, createdAt: now(),
      } }, { upsert: true, returnDocument: 'after' });
    } catch (error) {
      if (!duplicate(error)) throw error;
      order = await db('orders').findOne(key);
    }
  }
  assert(order, 409, 'Checkout changed. Try again.');
  assert(order.stripeLivemode === undefined || order.stripeLivemode === stripeLivemode, 409, 'This order belongs to a different payment environment.');
  const session = await client.checkout.sessions.create({
    mode: 'payment', customer_email: req.user.email,
    client_reference_id: order._id, metadata: { orderId: order._id },
    payment_method_types: ['card'],
    line_items: [{ quantity: 1, price_data: { currency: order.currency, unit_amount: order.amount, product_data: { name: order.title } } }],
    success_url: origin() + '/orders?checkout=returned&order=' + encodeURIComponent(order._id),
    cancel_url: origin() + '/courses/' + course._id,
  }, { idempotencyKey: 'edunex-checkout-' + order._id });
  assert(session.livemode === stripeLivemode && session.url, 502, 'Stripe did not return a usable checkout session.');
  await db('orders').updateOne({ _id: order._id, status: 'pending' }, { $set: { stripeSessionId: session.id, stripeLivemode } });
  res.json({ url: session.url });
}
billing.post('/courses/:courseId/checkout', role('student'), courseCheckout);
export async function fulfill(orderId, session) {
  await guardLegacyOrder(orderId);
  const order = await db('orders').findOne({ _id: orderId });
  assert(order && order.stripeSessionId === session.id && order.amount === session.amount_total && order.currency === session.currency && session.client_reference_id === orderId && session.mode === 'payment', 400, 'Payment does not match the order.');
  assert(stripeCheckoutConfigured() && session.livemode === (stripeCheckoutMode() === 'live') && (order.stripeLivemode === undefined || order.stripeLivemode === session.livemode), 400, 'Payment environment does not match the order.');
  if (session.status !== 'complete' || session.payment_status !== 'paid') return;
  const updated = await db('orders').findOneAndUpdate({ _id: order._id, status: { $in: ['pending', 'paid'] } }, {
    $set: { status: 'paid', paymentIntent: session.payment_intent, updatedAt: now() }, $min: { paidAt: now() },
  }, { returnDocument: 'after' });
  if (updated) {
    await enrollment(order.userId, order.courseId, 'payment');
    const current = await db('orders').findOne({ _id: order._id });
    if (current?.status === 'refunded') {
      await db('enrollments').updateOne({ userId: order.userId, courseId: order.courseId, source: 'payment' }, { $set: { status: 'revoked' } });
      return;
    }
    await notify(order.userId, 'paid:' + order._id, 'Payment confirmed for ' + order.title + '.');
  }
}
export async function webhook(req, res, {provider = stripe} = {}) {
  const client = provider();
  let event;
  try { event = client.webhooks.constructEvent(req.body, req.get('stripe-signature') || '', process.env.STRIPE_WEBHOOK_SECRET.trim()); }
  catch { return res.status(400).json({ error: 'Invalid webhook signature.' }); }
  assert(event.livemode === (stripeCheckoutMode() === 'live'), 400, 'Webhook belongs to a different payment environment.');
  const object = event.data.object;
  await guardLegacyProviderObject(object);
  if (object.metadata?.orderId) await guardLegacyOrder(object.metadata.orderId);
  if (['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type)) {
    const session = await client.checkout.sessions.retrieve(object.id);
    if (session.metadata?.orderId) await fulfill(session.metadata.orderId, session);
  }
  if (['checkout.session.expired', 'checkout.session.async_payment_failed'].includes(event.type) && object.metadata?.orderId) {
    const status = event.type.endsWith('.expired') ? 'expired' : 'failed';
    const order = await db('orders').findOneAndUpdate({ _id: object.metadata.orderId, stripeSessionId: object.id, status: 'pending' }, { $set: { status, updatedAt: now() } });
    if (order) await notify(order.userId, status + ':' + order._id, 'Checkout ' + status + ' for ' + order.title + '.');
  }
  if (event.type === 'charge.refunded' && typeof object.payment_intent === 'string') {
    const charge = await client.charges.retrieve(object.id);
    assert(charge.livemode === (stripeCheckoutMode() === 'live'),400,'Refund environment does not match.');
    let order = await db('orders').findOne({paymentIntent:charge.payment_intent});
    if(!order){
      const sessions=await client.checkout.sessions.list({payment_intent:charge.payment_intent,limit:1});
      const session=sessions.data[0];
      if(session?.metadata?.orderId)order=await db('orders').findOne({_id:session.metadata.orderId,stripeSessionId:session.id});
    }
    if(order){
      assert(charge.currency===order.currency&&charge.amount===order.amount&&Number.isSafeInteger(charge.amount_refunded)&&charge.amount_refunded>=0&&charge.amount_refunded<=order.amount,400,'Refund does not match the order.');
      const full=charge.refunded===true&&charge.amount_refunded===order.amount;
      await db('orders').updateOne({_id:order._id},{$max:{refundAmount:charge.amount_refunded},$set:{...(full&&{status:'refunded'}),updatedAt:now()}});
      if(full)await db('enrollments').updateOne({userId:order.userId,courseId:order.courseId,source:'payment'},{$set:{status:'revoked'}});
      await db('audit').updateOne({_id:event.id},{$setOnInsert:{userId:'stripe',action:full?'order.refunded':'order.partially_refunded',target:order._id,createdAt:now()}},{upsert:true});
      if(full)await notify(order.userId,'refunded:'+order._id,'Your payment was refunded and paid access was revoked.');
    }
  }
  res.json({ received: true });
}
const orderView = { stripeSessionId: 0, paymentIntent: 0 };
billing.get('/me/orders', role('student'), async (req, res) => res.json(await ownHistoryDb(req,'orders').find({ userId: req.user._id }, { projection: orderView }).sort({ createdAt: -1 }).limit(100).toArray()));
billing.post('/me/orders/:id/confirm', role('student'), async (req, res) => {
  await throttle('confirm-payment:' + req.user._id, 20, 60000);
  const key = { _id: req.params.id, userId: req.user._id };
  const order = await db('orders').findOne(key);
  assert(order, 404, 'Order not found.');
  const access = () => db('enrollments').findOne({ userId: order.userId, courseId: order.courseId, status: 'active', source: { $ne: 'demo' } }, { projection: { _id: 1 } });
  const existingAccess = await access();
  if (order.stripeSessionId && (order.status === 'pending' || (order.status === 'paid' && !existingAccess))) {
    const client = stripe();
    const session = await client.checkout.sessions.retrieve(order.stripeSessionId);
    await fulfill(order._id, session);
  }
  const current = await db('orders').findOne(key, { projection: { status: 1 } });
  res.json({ status: current.status, courseId: order.courseId, enrollmentActive: Boolean(existingAccess || await access()) });
});
billing.post('/me/orders/:id/refund-request', role('student'), async (req, res) => {
  const result = await db('orders').updateOne({ _id: req.params.id, userId: req.user._id, status: 'paid', refundStatus: { $nin: ['requested', 'submitted'] } }, { $set: { refundStatus: 'requested', refundRequestedAt: now() } });
  assert(result.matchedCount, 409, 'This order is not eligible for a new request.');
  await audit(req.user._id, 'order.refund_requested', req.params.id);
  res.json({ ok: true });
});
billing.get('/admin/orders', role('admin'), async (req, res) => res.json(await db('orders').find({}, { projection: orderView }).sort({ createdAt: -1 }).limit(100).toArray()));
billing.get('/studio/orders', role('instructor'), async (req,res)=>{
  const page=Number(req.query.page??1), size=50;
  assert(Number.isSafeInteger(page)&&page>=1&&page<=10000,400,'Choose a valid page.');
  const status=req.query.status;
  assert(!status||['all','paid','pending','failed','expired','refunded','refunds'].includes(status),400,'Choose a valid order status.');
  const ids=await instructorCourseIds(req.user._id);
  const scope={courseId:{$in:ids},tenantId:{$exists:false},...instructorPayments(req.user._id),
    ...(status==='refunds'?{refundStatus:{$in:['requested','submitted']}}:status&&status!=='all'?{status}:{})};
  const [orders,total]=await Promise.all([
    db('orders').find(scope,{projection:orderView}).sort({createdAt:-1,_id:-1}).skip((page-1)*size).limit(size).toArray(),
    db('orders').countDocuments(scope),
  ]);
  res.json({items:await withPayingStudents(orders),page,pages:Math.max(1,Math.ceil(total/size))});
});
async function decideRefund(req,res) {
  let scope={};
  if(req.user.role==='instructor'){
    const order=await db('orders').findOne({_id:req.params.id,tenantId:{$exists:false},...instructorPayments(req.user._id)},{projection:{courseId:1}});
    assert(order,404,'Order not found.');
    await findInstructorCourse(req.user._id,order.courseId);
    scope={courseId:order.courseId,tenantId:{$exists:false},...instructorPayments(req.user._id)};
  }
  assert(typeof req.body.approve === 'boolean', 400, 'Select a refund decision.');
  const approve = req.body.approve;
  const client = approve && stripe();
  const before = await db('orders').findOneAndUpdate({
    _id: req.params.id, ...scope, status: 'paid', refundStatus: approve ? { $in: ['requested', 'submitted'] } : 'requested',
  }, { $set: { refundStatus: approve ? 'submitted' : 'declined' } });
  assert(before, 409, 'This request is no longer open.');
  if (approve) await client.refunds.create({ payment_intent: before.paymentIntent }, { idempotencyKey: 'edunex-refund-' + before._id });
  await audit(req.user._id, approve ? 'order.refund_approved' : 'order.refund_declined', before._id);
  await notify(before.userId, 'refund-decision:' + before._id + ':' + approve, approve ? 'Your refund was submitted to the payment provider.' : 'Your refund request was declined.');
  res.json({ ok: true });
}
billing.post('/admin/orders/:id/refund', role('admin'), decideRefund);
billing.post('/studio/orders/:id/refund', role('instructor'), decideRefund);
