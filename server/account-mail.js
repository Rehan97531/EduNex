import nodemailer from 'nodemailer';
import parseAddresses from 'nodemailer/lib/addressparser/index.js';
import { assert, demo, http } from './db.js';

function smtpOptions() {
  try {
    const address = new URL(process.env.SMTP_URL);
    if (!['smtp:', 'smtps:'].includes(address.protocol) || !address.hostname ||
        !['', '/'].includes(address.pathname) || address.search || address.hash || !process.env.MAIL_FROM?.trim()) return null;
    const host = address.hostname.replace(/^\[|\]$/g, '').toLowerCase();
    const port = Number(address.port || (address.protocol === 'smtps:' ? 465 : 587));
    const secure = address.protocol === 'smtps:' || port === 465;
    const local = process.env.NODE_ENV !== 'production' && ['127.0.0.1', 'localhost', '::1'].includes(host);
    return { host, port, secure, requireTLS: !secure && !local, connectionTimeout: 8000, greetingTimeout: 8000,
      socketTimeout: 15000, ...(address.username && { auth: {
        user: decodeURIComponent(address.username),
        pass: host === 'smtp.gmail.com' ? decodeURIComponent(address.password).replace(/\s/g, '') : decodeURIComponent(address.password),
      } }) };
  } catch { return null; }
}

const demoAddress = email => email.toLowerCase().endsWith('.test');
export const smtpConfigured = () => Boolean(smtpOptions());

const connectionErrors = new Set(['ETIMEDOUT', 'ECONNECTION', 'ESOCKET', 'EDNS', 'ETLS']);
const beforeEnvelope = new Set(['CONN', 'EHLO', 'HELO', 'STARTTLS']);

function alternateGmail(options) {
  if (options.host !== 'smtp.gmail.com' || ![465, 587].includes(options.port)) return null;
  const secure = options.port === 587;
  return { ...options, port: secure ? 465 : 587, secure, requireTLS: !secure };
}

async function withSmtp(options, operation, retryable) {
  async function attempt(config) {
    const transport = nodemailer.createTransport(config);
    try { return await operation(transport); }
    finally { transport.close(); }
  }
  try { return await attempt(options); }
  catch (error) {
    const alternate = retryable(error) && alternateGmail(options);
    if (!alternate) throw error;
    return attempt(alternate);
  }
}

let smtpHealth;
export async function smtpReady() {
  if (smtpHealth?.expiresAt > Date.now()) return smtpHealth.ready;
  const options = smtpOptions();
  if (!options) return false;
  const ready = withSmtp(options, transport => transport.verify(), error => connectionErrors.has(error.code))
    .then(() => true, () => false);
  smtpHealth = { ready, expiresAt: Date.now() + 60000 };
  return ready;
}

export function accountEmailMode(email) {
  if (demoAddress(email)) return demo() ? 'demo' : null;
  return smtpConfigured() ? 'smtp' : null;
}

export function emailTestRecipient() {
  const email = process.env.SMTP_TEST_TO?.trim();
  return email && /^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/.test(email) && !demoAddress(email) ? email : null;
}

export async function sendAccountEmail({ to, subject, text, html }) {
  const options = smtpOptions();
  assert(options, 503, 'Real email is unavailable. Ask an administrator to configure SMTP.');
  const configuredSender = process.env.MAIL_FROM;
  const [sender] = parseAddresses(configuredSender);
  const gmailLogin = options.host === 'smtp.gmail.com' && options.auth?.user;
  const from = gmailLogin && sender?.address?.toLowerCase() === gmailLogin.toLowerCase()
    ? { name: 'EduNex', address: gmailLogin }
    : configuredSender;
  try {
    const result = await withSmtp(options, transport => transport.sendMail({ from, to: { address: to }, subject, text, html }),
      error => connectionErrors.has(error.code) && beforeEnvelope.has(error.command));
    if (!result.accepted.length) throw new Error('No recipient accepted');
  } catch (error) {
    const smtpCode = Number.isInteger(error.responseCode) ? error.responseCode : undefined;
    const mailFailure = error.code === 'EAUTH' ? 'smtp_authentication_failed'
      : connectionErrors.has(error.code) ? 'smtp_connection_failed'
      : smtpCode ? 'smtp_rejected' : 'delivery_failed';
    console.error(JSON.stringify({ event: 'account_email_failed', mailFailure, smtpCode }));
    throw Object.assign(http(503, 'The email server could not accept the message. Try again later.'), { mailFailure });
  }
}
