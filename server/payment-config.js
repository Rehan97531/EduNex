import { demo, inDemoWorkspace } from './db.js';

export function stripeCheckoutMode() {
  if (inDemoWorkspace()) return null;
  const key = process.env.STRIPE_SECRET_KEY?.trim() || '';
  const signingSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim() || '';
  const exampleValue = /your_(?:sandbox_|test_|live_)?key|from_the_(?:stripe_)?listener|placeholder|replace_me/i;
  if (!signingSecret.startsWith('whsec_') || exampleValue.test(key) || exampleValue.test(signingSecret)) return null;
  if (process.env.NODE_ENV === 'production') return /^(sk|rk)_live_/.test(key) ? 'live' : null;
  return /^(sk|rk)_test_/.test(key) ? 'test' : null;
}

export function stripeCheckoutConfigured() {
  return stripeCheckoutMode() !== null;
}

export function canSimulateCheckout(user) {
  return demo() && user?.role === 'student' && user.demoAccount === true;
}
