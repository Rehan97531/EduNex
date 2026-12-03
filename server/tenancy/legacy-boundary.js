// Explicit compatibility facade; driver prototypes and raw db() are never patched.
import { db as nativeDb, demo } from '../db.js';
import { check } from './policy.js';

const enabled = new WeakSet();
const courseOwned = new Set(['enrollments', 'orders', 'demoPayments', 'reviews', 'practiceAttempts',
  'tutor', 'tutorConversations', 'courseVideoAssignments', 'lessonVideoRecommendations', 'activity', 'downloadHistory']);
const allowedStages = new Set(['$match', '$sort', '$group', '$project', '$set', '$addFields', '$unwind',
  '$limit', '$skip', '$count', '$facet', '$lookup']);
export function enableLegacyBoundary(database) { enabled.add(database); }
export const boundaryEnabled = () => enabled.has(nativeDb('courses').db);
export const hasTenant = record => record && Object.hasOwn(record, 'tenantId');

async function taggedIds() {
  const ids = await nativeDb('courses').find({ tenantId: { $exists: true } }, { projection: { _id: 1 } }).limit(2001).toArray();
  check(ids.length <= 2000, 503, 'Legacy compatibility boundary requires a reviewed larger dataset adapter.');
  return ids.map(x => x._id);
}
async function predicate(name) {
  if (name === 'courses') {
    const tenant = boundaryEnabled() ? { tenantId: { $exists: false } } : {};
    return demo() ? tenant : { ...tenant, demoOnly: { $ne: true } };
  }
  if (name === 'assets') return { tenantId: { $exists: false } };
  if (courseOwned.has(name)) return { tenantId: { $exists: false }, courseId: { $nin: await taggedIds() } };
  if (name === 'audit') return { tenantId: { $exists: false }, target: { $nin: await taggedIds() } };
  return null;
}
const and = (filter = {}, bound) => bound ? { $and: [filter, bound] } : filter;
function safeExpression(value) {
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    check(!['$function', '$accumulator', '$where', '$out', '$merge', '$unionWith', '$graphLookup'].includes(key),
      400, 'Unreviewed legacy pipeline expression.');
    safeExpression(child);
  }
}
async function pipelineFor(name, pipeline) {
  check(Array.isArray(pipeline), 400, 'Pipeline required.');
  const out = [];
  for (const stage of pipeline) {
    const keys = Object.keys(stage); check(keys.length === 1 && allowedStages.has(keys[0]), 400, 'Unreviewed legacy stage.');
    safeExpression(stage);
    if (stage.$lookup) {
      const lookup = stage.$lookup;
      // These are the existing publicMetrics joins, not arbitrary user-supplied pipelines.
      check(['enrollments', 'reviews'].includes(lookup.from) && lookup.localField === '_id'
        && lookup.foreignField === 'courseId' && !lookup.let, 400, 'Unreviewed legacy lookup.');
      out.push({ $lookup: { ...lookup, pipeline: await pipelineFor(lookup.from, lookup.pipeline || []) } });
    } else if (stage.$facet) {
      out.push({ $facet: Object.fromEntries(await Promise.all(Object.entries(stage.$facet)
        .map(async ([key, stages]) => [key, await pipelineFor(name, stages)]))) });
    } else out.push(stage);
  }
  const bound = await predicate(name);
  return bound ? [{ $match: bound }, ...out] : out;
}
function lazyCursor(create) {
  const operations = [];
  let promise;
  const cursor = {
    sort(v) { operations.push(['sort', v]); return cursor; },
    skip(v) { operations.push(['skip', v]); return cursor; },
    limit(v) { operations.push(['limit', v]); return cursor; },
    project(v) { operations.push(['project', v]); return cursor; },
    async toArray() { return (await get()).toArray(); },
    async next() { return (await get()).next(); },
    async *[Symbol.asyncIterator]() { for await (const value of await get()) yield value; },
  };
  function get() { return promise ??= Promise.resolve().then(create).then(c => {
    for (const [method, value] of operations) c = c[method](value);
    return c;
  }); }
  return cursor;
}
async function legacyDocument(document) {
  check(!hasTenant(document), 403, 'Tenant write is not enabled.');
  if (document.courseId) {
    const course = await nativeDb('courses').findOne({ _id: document.courseId }, { projection: { tenantId: 1 } });
    check(!hasTenant(course), 403, 'Tenant write is not enabled.');
  }
}
function assertUpdate(update) {
  const text = JSON.stringify(update);
  check(!/"tenantId"(?:\s*:)/.test(text), 403, 'Tenant ownership cannot be changed through legacy services.');
}
export function legacyDb(name) {
  const native = nativeDb(name);
  if (!enabled.has(native.db) && (name !== 'courses' || demo())) return native;
  if (!['courses', 'assets', 'audit'].includes(name) && !courseOwned.has(name)) return native;
  return Object.freeze({
    find: (filter = {}, options) => lazyCursor(async () => native.find(and(filter, await predicate(name)), options)),
    aggregate: (pipeline = [], options) => lazyCursor(async () => native.aggregate(await pipelineFor(name, pipeline), options)),
    async findOne(filter = {}, options) { return native.findOne(and(filter, await predicate(name)), options); },
    async countDocuments(filter = {}, options) { return native.countDocuments(and(filter, await predicate(name)), options); },
    async distinct(field, filter = {}, options) { return native.distinct(field, and(filter, await predicate(name)), options); },
    async insertOne(document, options) { await legacyDocument(document); return native.insertOne(document, options); },
    async updateOne(filter, update, options) { assertUpdate(update); return native.updateOne(and(filter, await predicate(name)), update, options); },
    async updateMany(filter, update, options) { assertUpdate(update); return native.updateMany(and(filter, await predicate(name)), update, options); },
    async findOneAndUpdate(filter, update, options) { assertUpdate(update); return native.findOneAndUpdate(and(filter, await predicate(name)), update, options); },
    async findOneAndDelete(filter, options) { return native.findOneAndDelete(and(filter, await predicate(name)), options); },
    async deleteOne(filter, options) { return native.deleteOne(and(filter, await predicate(name)), options); },
    async deleteMany(filter, options) { return native.deleteMany(and(filter, await predicate(name)), options); },
    async bulkWrite(operations, options) {
      const bound = await predicate(name), safe = [];
      for (const op of operations) {
        if (op.updateOne) { assertUpdate(op.updateOne.update); safe.push({ updateOne: { ...op.updateOne, filter: and(op.updateOne.filter, bound) } }); }
        else if (op.deleteOne) safe.push({ deleteOne: { filter: and(op.deleteOne.filter, bound) } });
        else check(false, 400, 'Unreviewed legacy bulk operation.');
      }
      return native.bulkWrite(safe, options);
    },
  });
}
export async function guardLegacyCourse(courseId) {
  const tenantCheck = boundaryEnabled();
  if (!tenantCheck && demo()) return;
  const course = await nativeDb('courses').findOne({ _id: courseId }, { projection: { tenantId: 1, demoOnly: 1 } });
  check(demo() || course?.demoOnly !== true, 404, 'Course not found.');
  check(!tenantCheck || !hasTenant(course), 403, 'This tenant operation is not enabled in P1-B.');
}
export async function guardLegacyOrder(orderId, filter = {}) {
  if (!boundaryEnabled()) return;
  const order = await nativeDb('orders').findOne({ _id: orderId, ...filter });
  check(!hasTenant(order), 403, 'This tenant payment operation is not enabled in P1-B.');
  if (order?.courseId) await guardLegacyCourse(order.courseId);
}

export async function guardLegacyProviderObject(object) {
  if (!boundaryEnabled()) return;
  const selectors = [];
  if (typeof object?.metadata?.orderId === 'string') selectors.push({ _id: object.metadata.orderId });
  if (typeof object?.id === 'string') selectors.push({ stripeSessionId: object.id });
  if (typeof object?.payment_intent === 'string') selectors.push({ paymentIntent: object.payment_intent });
  if (!selectors.length) return;
  const records = await nativeDb('orders').find({ $or: selectors }).limit(4).toArray();
  check(records.length < 4, 409, 'Ambiguous stored provider references.');
  for (const record of records) {
    check(!hasTenant(record), 403, 'Tenant provider fulfillment is not enabled in P1-B.');
    await guardLegacyCourse(record.courseId);
  }
}
