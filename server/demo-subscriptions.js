import { instructorPlans } from '../shared/subscription-plans.js';

const dayMs = 86400000;

export function subscriptionDates(record) {
  const plan = instructorPlans.find(item => item.months === record?.months);
  if (!plan || !record.createdAt) return null;
  const startsAt = new Date(record.createdAt);
  if (!Number.isFinite(+startsAt)) return null;
  const expiresAt = new Date(startsAt);
  const day = expiresAt.getUTCDate();
  // Clamp end-of-month activations to the last day of the target month.
  expiresAt.setUTCMonth(expiresAt.getUTCMonth() + plan.months + 1, 0);
  expiresAt.setUTCDate(Math.min(day, expiresAt.getUTCDate()));
  return { plan, startsAt, expiresAt };
}

export function subscriptionView(account, referenceTime = new Date()) {
  const record = account?.simulatedSubscription;
  const dates = subscriptionDates(record);
  if (!dates) return null;
  const { plan, startsAt, expiresAt } = dates;
  const daysRemaining = Math.max(0, Math.ceil((expiresAt - referenceTime) / dayMs));
  return {
    id: account._id, linkedLogin: Boolean(account.subscriptionLoginId), name: record.instructorName || account.name,
    sourceAccountId: record.sourceAccountId, adminTest: record.adminTest === true,
    plan: plan.name, months: plan.months, amountCents: record.amountCents, currency: record.currency,
    startsAt, expiresAt, daysRemaining,
    status: account.status !== 'active' ? 'Suspended' : daysRemaining ? 'Active' : 'Expired',
  };
}

export function linkedDemoFilter(loginId) {
  return { role: 'instructor', demoSubscription: true, $or: [
    { subscriptionLoginId: loginId },
    { subscriptionLoginId: { $exists: false }, 'simulatedSubscription.sourceAccountId': loginId, 'simulatedSubscription.adminTest': { $ne: true } },
  ] };
}

export function subscriptionHistory(account, referenceTime = new Date()) {
  return (account?.demoSubscriptionHistory || []).map((record, index) => {
    const payment = subscriptionView({ ...account, simulatedSubscription: record }, referenceTime);
    const next = account.demoSubscriptionHistory[index + 1] || account.simulatedSubscription;
    return payment && {...payment, status:'Replaced', daysRemaining:0, expiresAt: new Date(Math.min(+payment.expiresAt, +new Date(next.createdAt)))};
  }).filter(Boolean).reverse();
}
