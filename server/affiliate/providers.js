// Email and payout providers. Until the client picks real vendors (Q12), both run in
// demo mode: emails are stored in an outbox that admin can read, and payouts get a
// dummy UTR. To go live, implement the "real" branches and set EMAIL_PROVIDER /
// PAYOUT_PROVIDER in the server environment.
import crypto from 'node:crypto';
import { col } from './repo.js';

export const emailMode = () => (process.env.EMAIL_PROVIDER ? 'live' : 'demo');
export const payoutMode = () => (process.env.PAYOUT_PROVIDER ? 'live' : 'demo');
export const adminKeyMode = () => (process.env.ADMIN_KEY ? 'live' : 'demo');

const TEMPLATES = {
  welcome: (d) => [`Welcome to the affiliate programme, ${d.name}`, `Your code is ${d.code}. Share ${d.link} and you will earn on every recharge your referrals make.`],
  reset: (d) => ['Reset your affiliate password', `Open this link within 1 hour to set a new password: ${d.link}\nIf you did not ask for this, ignore this email.`],
  password_changed: (d) => ['Your password was changed', `Hi ${d.name}, your affiliate password was just changed and other devices were signed out. If this was not you, contact support.`],
  withdrawal_requested: (d) => [`Withdrawal of ₹${d.amount} requested`, `We received your request. You will get ₹${d.net} after TDS of ₹${d.tds}, usually within 2 working days.`],
  withdrawal_approved: (d) => [`Withdrawal of ₹${d.amount} approved`, `Your withdrawal is approved and the transfer to ${d.account} has started.`],
  withdrawal_paid: (d) => [`₹${d.net} paid to your bank`, `We paid ₹${d.net} to ${d.account}. UTR ${d.reference}. TDS of ₹${d.tds} will show in your Form 26AS.`],
  withdrawal_rejected: (d) => [`Withdrawal of ₹${d.amount} not approved`, `Reason: ${d.reason}. The amount is back in your available balance.`],
  payout_details_verified: (d) => ['Payout details verified', `Hi ${d.name}, your PAN and bank account are verified. You can now withdraw.`],
  payout_details_rejected: (d) => ['Payout details need a fix', `Hi ${d.name}, we could not verify your PAN and bank account: ${d.note}`],
};

// Never throws: a failed email must not fail the action that triggered it.
export async function sendEmail(to, template, data = {}) {
  try {
    const [subject, body] = TEMPLATES[template](data);
    if (emailMode() === 'live') {
      // Real vendor goes here (for example SES, SendGrid or MSG91). Not chosen yet.
      console.warn('EMAIL_PROVIDER is set but no vendor is implemented; storing in outbox instead');
    }
    return await col('AffiliateOutbox').insert({ to, template, subject, body, mode: emailMode(), at: new Date() });
  } catch (e) { console.error('email', e); return null; }
}

// Returns the bank reference for a transfer.
export async function sendPayout({ amount, account }) {
  if (payoutMode() === 'live') throw Object.assign(new Error('PAYOUT_PROVIDER is set but no payout vendor is implemented yet'), { status: 501 });
  return { reference: 'DEMO-UTR' + crypto.randomInt(1e9, 1e10 - 1), mode: 'demo', amount, account };
}
