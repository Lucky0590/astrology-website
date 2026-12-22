// Affiliate module business logic: sign-up and sign-in (AUTH-06), profile (AFF-01),
// links and codes (AFF-02), referral tracking (AFF-03), commission (AFF-04),
// reports (AFF-05), balance and withdrawals (AFF-06, J6) and admin control (AFF-07, ADM-09).
import crypto from 'node:crypto';
import { col } from './repo.js';
import { dbEnvName, hasDb } from '../db.js';
import { seedAffiliates } from './seed.js';
import { adminKeyMode, emailMode, payoutMode, sendEmail, sendPayout } from './providers.js';

const DAY = 864e5;
const err = (status, message) => Object.assign(new Error(message), { status });
const money = (n) => Math.round(n * 100) / 100;
const now = () => new Date();

const Affiliates = () => col('Affiliate');
const Links = () => col('AffiliateLink');
const Clicks = () => col('AffiliateClick');
const Referrals = () => col('AffiliateReferral');
const Commissions = () => col('Commission');
const Withdrawals = () => col('Withdrawal');
const Tickets = () => col('AffiliateTicket');
const Settings = () => col('AffiliateSettings');

// ---------- Commission rules (admin-editable, AFF-07 / ADM-05) ----------
// Working assumptions for open questions Q8 and Q9; admin can change every value.
export const DEFAULT_RULES = {
  rechargePct: 10,          // % of each wallet recharge by a referred user (cash in, so consultations are not counted twice)
  orderPct: 5,              // % of shop order value excluding shipping
  firstRechargeBonus: 50,   // flat bonus when the referred user makes the first recharge (the qualifying action)
  firstRechargeMin: 100,    // minimum first recharge that qualifies
  windowMonths: 12,         // commission applies for this long after the referred user signs up
  cookieDays: 30,           // a link click is remembered this long before sign-up
  holdDays: 7,              // pending until the refund window closes, then available
  minWithdrawal: 500,
  tdsPct: 2,                // TDS on commission (section 194H); confirm with the client's accountant
  autoApprove: true,        // new affiliates can share links at once; payouts still need KYC
  tiers: [
    { name: 'Bronze', minConversions: 0, bonusPct: 0 },
    { name: 'Silver', minConversions: 10, bonusPct: 2 },
    { name: 'Gold', minConversions: 30, bonusPct: 5 },
  ],
};

let seedPromise = null;
async function ready() {
  if (!seedPromise) seedPromise = (async () => { if (!(await Affiliates().count())) await seedAffiliates(col, { hashPassword, DEFAULT_RULES }); })().catch((e) => { seedPromise = null; throw e; });
  return seedPromise;
}

export async function getRules() {
  await ready();
  const s = await Settings().findOne({ key: 'rules' });
  return { ...DEFAULT_RULES, ...(s?.value || {}) };
}

// ---------- Passwords and tokens ----------
export function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(pw, salt, 32).toString('hex');
}
function checkPassword(pw, stored) {
  if (!stored) return false;
  const [salt, hash] = stored.split(':');
  const a = Buffer.from(hash, 'hex'), b = crypto.scryptSync(pw, salt, 32);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const runtimeSecret = crypto.randomBytes(32).toString('hex');
function secret() {
  if (process.env.AFFILIATE_SECRET) return process.env.AFFILIATE_SECRET;
  const env = dbEnvName();
  // No explicit secret: derive one from the private database URL so tokens survive serverless restarts.
  return env ? crypto.createHash('sha256').update('aff:' + process.env[env]).digest('hex') : runtimeSecret;
}
const b64 = (s) => Buffer.from(s).toString('base64url');
export function signToken(id) {
  const body = b64(JSON.stringify({ sub: id, iat: Date.now(), exp: Date.now() + 7 * DAY }));
  return body + '.' + crypto.createHmac('sha256', secret()).update(body).digest('base64url');
}
function readToken(token) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig) return null;
  const want = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  if (sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  const p = JSON.parse(Buffer.from(body, 'base64url').toString());
  return p.exp > Date.now() ? p : null;
}

export async function authAffiliate(header) {
  await ready();
  const t = readToken(String(header || '').replace(/^Bearer\s+/i, ''));
  if (!t) throw err(401, 'Your session has expired. Please sign in again.');
  const a = await Affiliates().findOne({ _id: t.sub });
  // Changing the password signs out every older session.
  if (a && a.passwordChangedAt && (t.iat || 0) < new Date(a.passwordChangedAt).getTime()) throw err(401, 'Your password was changed. Please sign in again.');
  if (!a) throw err(401, 'Your session has expired. Please sign in again.');
  if (a.status === 'suspended' || a.status === 'rejected') throw err(403, 'This affiliate account is ' + a.status + '. Contact support.');
  return a;
}

// ---------- Registration and sign-in (AUTH-06, F01, F02) ----------
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function publicAffiliate(a) {
  const { passwordHash, ...rest } = a;
  return { ...rest, hasPassword: !!a.passwordHash, bank: a.bank?.account ? { ...a.bank, account: '•••• ' + a.bank.account.slice(-4) } : a.bank || {} };
}
async function uniqueCode(name) {
  const base = (name.split(/\s+/)[0] || 'AFF').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'AFF';
  for (let i = 0; i < 50; i++) {
    const c = i ? base + (10 + Math.floor(Math.random() * 90)) : base;
    if (!(await Affiliates().findOne({ code: c })) && !(await Links().findOne({ slug: c }))) return c;
  }
  return base + crypto.randomBytes(3).toString('hex').toUpperCase();
}

export async function register(body = {}) {
  await ready();
  const name = String(body.name || '').trim(), email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || ''), phone = String(body.phone || '').replace(/\D/g, '');
  const fields = {};
  if (name.length < 2) fields.name = 'Enter your full name';
  if (!EMAIL.test(email)) fields.email = 'Enter a valid email address';
  if (password.length < 8 || !/\d/.test(password) || !/[A-Za-z]/.test(password)) fields.password = 'Use at least 8 characters with a letter and a number';
  if (phone && !/^[6-9]\d{9}$/.test(phone)) fields.phone = 'Enter a 10-digit Indian mobile number';
  if (!body.agree) fields.agree = 'Accept the affiliate terms to continue';
  if (Object.keys(fields).length) throw Object.assign(err(400, 'Please fix the highlighted fields'), { fields });
  if (await Affiliates().findOne({ email })) throw Object.assign(err(409, 'An affiliate account already uses this email'), { fields: { email: 'Already registered. Sign in instead.' } });
  const rules = await getRules();
  const code = await uniqueCode(name);
  const type = ['influencer', 'astrologer', 'user', 'business', 'other'].includes(body.type) ? body.type : 'influencer';
  const a = await Affiliates().insert({
    name, email, phone, passwordHash: hashPassword(password), type, channel: String(body.channel || '').slice(0, 200),
    audience: String(body.audience || '').slice(0, 40), code, status: rules.autoApprove ? 'active' : 'pending',
    kycStatus: 'not_submitted', bank: {}, joinedAt: now(),
  });
  await Links().insert({ affiliateId: a._id, slug: code, name: 'Main link', target: '/', archived: false, createdAt: now() });
  await sendEmail(a.email, 'welcome', { name: a.name.split(' ')[0], code, link: (body.origin || '') + '/r/' + code });
  return { token: signToken(a._id), affiliate: publicAffiliate(a) };
}

const attempts = new Map();
export async function login({ email, password } = {}) {
  await ready();
  const e = String(email || '').trim().toLowerCase();
  const t = attempts.get(e) || { n: 0, until: 0 };
  if (t.until > Date.now()) throw err(429, 'Too many attempts. Try again in a few minutes.');
  const a = await Affiliates().findOne({ email: e });
  if (a && !a.passwordHash) throw err(400, 'You joined from your website account. Open it from Profile, then Affiliate earnings, or use Forgot password to set one.');
  if (!a || !checkPassword(String(password || ''), a.passwordHash)) {
    t.n += 1; if (t.n >= 5) { t.n = 0; t.until = Date.now() + 5 * 60e3; } attempts.set(e, t);
    throw err(401, 'Email or password is incorrect');
  }
  attempts.delete(e);
  if (a.status === 'suspended' || a.status === 'rejected') throw err(403, 'This affiliate account is ' + a.status + '. Contact support.');
  return { token: signToken(a._id), affiliate: publicAffiliate(a) };
}

export async function changePassword(a, { current, next } = {}) {
  const fields = {};
  if (a.passwordHash && !checkPassword(String(current || ''), a.passwordHash)) fields.current = 'Current password is incorrect';
  const n = String(next || '');
  if (n.length < 8 || !/\d/.test(n) || !/[A-Za-z]/.test(n)) fields.next = 'Use at least 8 characters with a letter and a number';
  else if (n === current) fields.next = 'Choose a password you have not used here';
  if (Object.keys(fields).length) throw Object.assign(err(400, 'Please fix the highlighted fields'), { fields });
  const changed = new Date(Date.now() - 1);
  await Affiliates().update(a._id, { passwordHash: hashPassword(n), passwordChangedAt: changed });
  await sendEmail(a.email, 'password_changed', { name: a.name.split(' ')[0] });
  return { ok: true, token: signToken(a._id) };
}

// Reset tokens are signed, expire in 1 hour and stop working once the password changes.
function resetSig(a, exp) { return crypto.createHmac('sha256', secret()).update(['reset', a._id, exp, a.passwordHash].join('|')).digest('base64url'); }
export async function forgot({ email, origin } = {}) {
  await ready();
  const out = { ok: true, message: 'If that email is registered, a reset link is on its way.', emailMode: emailMode() };
  const a = await Affiliates().findOne({ email: String(email || '').trim().toLowerCase() });
  if (a) {
    const exp = Date.now() + 3600e3;
    const token = b64(JSON.stringify({ sub: a._id, exp })) + '.' + resetSig(a, exp);
    const link = (origin || '') + '/affiliate/reset?token=' + encodeURIComponent(token);
    await sendEmail(a.email, 'reset', { link });
    // Demo mode only (no email vendor yet), and only for sample accounts on example.com,
    // so the on-screen link can never be used to take over a real person's account.
    if (emailMode() === 'demo' && /@example\.com$/.test(a.email)) out.demoLink = link;
  }
  return out;
}
export async function resetPassword({ token, password } = {}) {
  await ready();
  const [body, sig] = String(token || '').split('.');
  let p = null; try { p = JSON.parse(Buffer.from(body, 'base64url').toString()); } catch (e) { /* bad token */ }
  const a = p && (await Affiliates().findOne({ _id: p.sub }));
  const want = a && resetSig(a, p.exp);
  if (!a || p.exp < Date.now() || !sig || sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) throw err(400, 'This reset link has expired or was already used. Ask for a new one.');
  const n = String(password || '');
  if (n.length < 8 || !/\d/.test(n) || !/[A-Za-z]/.test(n)) throw Object.assign(err(400, 'Please fix the highlighted fields'), { fields: { password: 'Use at least 8 characters with a letter and a number' } });
  await Affiliates().update(a._id, { passwordHash: hashPassword(n), passwordChangedAt: new Date(Date.now() - 1) });
  await sendEmail(a.email, 'password_changed', { name: a.name.split(' ')[0] });
  return { ok: true, token: signToken(a._id) };
}

// ---------- Tracking (AFF-02, AFF-03, J7) ----------
const SAFE_TARGET = /^\/(?!\/)[\w\-/?=&#.%]*$/;
export async function trackClick({ code } = {}) {
  await ready();
  const slug = String(code || '').trim().toUpperCase();
  const link = slug && (await Links().findOne({ slug }));
  if (!link || link.archived) return { ok: false, target: '/' };
  const a = await Affiliates().findOne({ _id: link.affiliateId });
  if (!a || a.status !== 'active') return { ok: false, target: '/' };
  await Clicks().insert({ affiliateId: a._id, linkId: link._id, at: now() });
  const rules = await getRules();
  return { ok: true, code: slug, affiliate: a.name.split(' ')[0], cookieDays: rules.cookieDays, target: SAFE_TARGET.test(link.target || '') ? link.target : '/' };
}

// Called when a seeker finishes sign-up with a remembered link code. First touch wins.
export async function attributeSignup({ userId, name, phone, code, clickedAt } = {}) {
  await ready();
  if (!userId || !code) return { attributed: false, reason: 'missing' };
  const existing = await Referrals().findOne({ userId: String(userId) });
  if (existing) return { attributed: false, reason: 'already_attributed' };
  const rules = await getRules();
  if (clickedAt && Date.now() - new Date(clickedAt).getTime() > rules.cookieDays * DAY) return { attributed: false, reason: 'expired' };
  const link = await Links().findOne({ slug: String(code).toUpperCase() });
  const a = link && (await Affiliates().findOne({ _id: link.affiliateId }));
  if (!a || a.status !== 'active') return { attributed: false, reason: 'unknown_code' };
  if (a.userId === String(userId) || (phone && a.phone && a.phone === String(phone).replace(/\D/g, '').slice(-10))) return { attributed: false, reason: 'self_referral' };
  const joined = now();
  const parts = String(name || 'New user').trim().split(/\s+/);
  await Referrals().insert({
    affiliateId: a._id, linkId: link._id, userId: String(userId), name: parts[0] + (parts[1] ? ' ' + parts[1][0] + '.' : ''),
    joinedAt: joined, status: 'registered', spend: 0, expiresAt: new Date(joined.getTime() + rules.windowMonths * 30 * DAY),
  });
  return { attributed: true, affiliate: a.name.split(' ')[0] };
}

// Called by the wallet (recharge) and shop (order) modules after a successful payment.
export async function onPayment({ userId, kind, amount, ref }) {
  await ready();
  const r = await Referrals().findOne({ userId: String(userId) });
  if (!r || new Date(r.expiresAt) < now()) return [];
  const a = await Affiliates().findOne({ _id: r.affiliateId });
  if (!a || a.status !== 'active') return [];
  const rules = await getRules();
  const tier = await tierFor(a._id, rules);
  const at = now(), availableAt = new Date(at.getTime() + rules.holdDays * DAY);
  const rows = [];
  const base = { affiliateId: a._id, referralId: r._id, linkId: r.linkId, sourceRef: ref, status: 'pending', at, availableAt };
  if (r.status !== 'converted' && kind === 'recharge' && amount >= rules.firstRechargeMin && rules.firstRechargeBonus > 0) {
    rows.push({ ...base, kind: 'first_recharge', base: amount, rate: 0, amount: rules.firstRechargeBonus, note: 'Qualifying first recharge' });
  }
  const pct = (kind === 'order' ? rules.orderPct : rules.rechargePct) + (tier.bonusPct || 0);
  if (pct > 0) rows.push({ ...base, kind, base: amount, rate: pct, amount: money((amount * pct) / 100) });
  for (const c of rows) await Commissions().insert(c);
  const patch = { spend: money((r.spend || 0) + amount) };
  if (r.status !== 'converted' && (kind === 'order' || amount >= rules.firstRechargeMin)) Object.assign(patch, { status: 'converted', firstPaidAt: at });
  await Referrals().update(r._id, patch);
  return rows;
}

// Refunds and cancelled orders reverse commission that is not yet withdrawn.
export async function reverseForSource(sourceRef, note = 'Refunded') {
  await ready();
  const rows = (await Commissions().find({ sourceRef })).filter((c) => c.status !== 'reversed');
  for (const c of rows) await Commissions().update(c._id, { status: 'reversed', note });
  return { reversed: rows.length };
}

// ---------- Balances, tiers ----------
async function mature(affiliateId) {
  const due = (await Commissions().find({ affiliateId, status: 'pending' })).filter((c) => new Date(c.availableAt) <= now());
  for (const c of due) await Commissions().update(c._id, { status: 'available' });
}
async function tierFor(affiliateId, rules) {
  const since = Date.now() - 30 * DAY;
  const conv = (await Referrals().find({ affiliateId, status: 'converted' })).filter((r) => new Date(r.firstPaidAt).getTime() >= since).length;
  const tiers = [...rules.tiers].sort((a, b) => a.minConversions - b.minConversions);
  let cur = tiers[0], next = null;
  for (const t of tiers) if (conv >= t.minConversions) cur = t;
  next = tiers.find((t) => t.minConversions > conv) || null;
  return { ...cur, conversions30d: conv, next: next && { ...next, needed: next.minConversions - conv } };
}
async function balances(affiliateId) {
  await mature(affiliateId);
  const cs = await Commissions().find({ affiliateId });
  const ws = await Withdrawals().find({ affiliateId });
  const sum = (arr) => money(arr.reduce((s, x) => s + x.amount, 0));
  const earned = sum(cs.filter((c) => c.status === 'available'));
  const pending = sum(cs.filter((c) => c.status === 'pending'));
  const committed = sum(ws.filter((w) => w.status !== 'rejected'));
  return {
    available: money(earned - committed), pending, lifetime: money(earned + pending),
    inProcess: sum(ws.filter((w) => w.status === 'requested' || w.status === 'approved')),
    paid: sum(ws.filter((w) => w.status === 'paid')), reversed: sum(cs.filter((c) => c.status === 'reversed')),
  };
}

// ---------- Dashboard (F03) and reports (F07) ----------
const dayKey = (d) => new Date(d).toISOString().slice(0, 10);
function series(days, rows, val = () => 1) {
  const out = [], idx = {};
  const start = new Date(); start.setUTCHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i--) { const k = dayKey(start.getTime() - i * DAY); idx[k] = out.length; out.push({ date: k, value: 0 }); }
  for (const r of rows) { const k = dayKey(r.at); if (k in idx) out[idx[k]].value = money(out[idx[k]].value + val(r)); }
  return out;
}
async function linkMap(affiliateId) { return Object.fromEntries((await Links().find({ affiliateId })).map((l) => [l._id, l])); }

export async function dashboard(a) {
  const rules = await getRules();
  const [bal, tier, refs, cs, clicks] = await Promise.all([balances(a._id), tierFor(a._id, rules), Referrals().find({ affiliateId: a._id }), Commissions().find({ affiliateId: a._id }), Clicks().find({ affiliateId: a._id })]);
  const since = Date.now() - 30 * DAY, prev = since - 30 * DAY;
  const inWin = (d, from, to = Infinity) => { const t = new Date(d).getTime(); return t >= from && t < to; };
  const k = (from, to) => ({
    clicks: clicks.filter((c) => inWin(c.at, from, to)).length,
    signups: refs.filter((r) => inWin(r.joinedAt, from, to)).length,
    conversions: refs.filter((r) => r.firstPaidAt && inWin(r.firstPaidAt, from, to)).length,
    earnings: money(cs.filter((c) => c.status !== 'reversed' && inWin(c.at, from, to)).reduce((s, c) => s + c.amount, 0)),
  });
  const links = await linkMap(a._id);
  // Recent activity feed (SOW E step 2 "monitor referral activity"): clicks grouped by day and link, sign-ups and payments.
  const activity = [
    ...refs.map((r) => ({ type: 'signup', at: r.joinedAt, text: `${r.name} signed up`, link: links[r.linkId]?.name })),
    ...cs.filter((c) => c.kind !== 'first_recharge').map((c) => ({ type: c.status === 'reversed' ? 'reversed' : c.kind, at: c.at, text: `${refs.find((r) => r._id === c.referralId)?.name || 'A referral'} ${c.kind === 'order' ? 'placed a shop order' : 'recharged'} ₹${Math.round(c.base).toLocaleString('en-IN')}`, amount: c.status === 'reversed' ? 0 : c.amount, link: links[c.linkId]?.name })),
  ];
  const clickDays = {};
  for (const c of clicks) { if (Date.now() - new Date(c.at).getTime() > 2 * DAY) continue; const k = dayKey(c.at); clickDays[k] = clickDays[k] || { type: 'clicks', at: c.at, n: 0, by: {} }; clickDays[k].n++; const ln = links[c.linkId]?.name || 'a link'; clickDays[k].by[ln] = (clickDays[k].by[ln] || 0) + 1; if (c.at > clickDays[k].at) clickDays[k].at = c.at; }
  for (const v of Object.values(clickDays)) { const top = Object.entries(v.by).sort((x, y) => y[1] - x[1])[0]; activity.push({ type: 'clicks', at: v.at, text: `${v.n} ${v.n === 1 ? 'person' : 'people'} opened your links`, link: top ? 'most from ' + top[0] : undefined }); }
  activity.sort((x, y) => new Date(y.at) - new Date(x.at));
  return {
    totals: { referrals: clicks.length, registrations: refs.length, conversions: refs.filter((r) => r.status === 'converted').length, clicks: clicks.length, earnings: bal.lifetime, conversionRate: refs.length ? money((refs.filter((r) => r.status === 'converted').length / refs.length) * 100) : 0 },
    activity: activity.slice(0, 8),
    affiliate: publicAffiliate(a), balances: bal, tier, rules: pick(rules, ['rechargePct', 'orderPct', 'firstRechargeBonus', 'holdDays', 'minWithdrawal', 'windowMonths']),
    last30: k(since), prev30: k(prev, since),
    earningsSeries: series(30, cs.filter((c) => c.status !== 'reversed'), (c) => c.amount),
    recentReferrals: refs.sort((x, y) => new Date(y.joinedAt) - new Date(x.joinedAt)).slice(0, 5).map((r) => ({ ...r, link: links[r.linkId]?.name })),
    mainLink: links[Object.keys(links).find((id) => links[id].slug === a.code)] || null,
    checklist: [
      { id: 'link', label: 'Share your first link', done: clicks.length > 0, href: '/affiliate/links' },
      { id: 'bank', label: 'Add bank account and PAN', done: !!(a.bank?.account && a.pan), href: '/affiliate/profile' },
      { id: 'kyc', label: 'Get payout details verified', done: a.kycStatus === 'verified', href: '/affiliate/profile' },
      { id: 'withdraw', label: 'Make your first withdrawal', done: (await Withdrawals().count({ affiliateId: a._id })) > 0, href: '/affiliate/withdrawals' },
    ],
  };
}
const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]));

export async function reports(a, { days = 30 } = {}) {
  const n = [7, 30, 90, 365].includes(Number(days)) ? Number(days) : 30;
  const since = Date.now() - n * DAY;
  const after = (d) => new Date(d).getTime() >= since;
  const [refs, cs, clicks, links] = await Promise.all([Referrals().find({ affiliateId: a._id }), Commissions().find({ affiliateId: a._id }), Clicks().find({ affiliateId: a._id }), linkMap(a._id)]);
  const C = clicks.filter((c) => after(c.at)), R = refs.filter((r) => after(r.joinedAt)), V = refs.filter((r) => r.firstPaidAt && after(r.firstPaidAt));
  const E = cs.filter((c) => c.status !== 'reversed' && after(c.at));
  const sum = (arr) => money(arr.reduce((s, c) => s + c.amount, 0));
  const byLink = Object.values(links).map((l) => {
    const lc = C.filter((c) => c.linkId === l._id).length, lr = R.filter((r) => r.linkId === l._id).length, lv = V.filter((r) => r.linkId === l._id).length;
    return { id: l._id, name: l.name, slug: l.slug, clicks: lc, signups: lr, conversions: lv, earnings: sum(E.filter((c) => c.linkId === l._id)), conversionRate: lc ? money((lv / lc) * 100) : 0 };
  }).sort((x, y) => y.earnings - x.earnings);
  const byKind = ['first_recharge', 'recharge', 'order'].map((kind) => ({ kind, amount: sum(E.filter((c) => c.kind === kind)), count: E.filter((c) => c.kind === kind).length }));
  return {
    days: n, totals: { clicks: C.length, signups: R.length, conversions: V.length, earnings: sum(E), spend: money(V.reduce((s, r) => s + (r.spend || 0), 0)) },
    clicksSeries: series(Math.min(n, 90), C.map((c) => ({ at: c.at }))), signupSeries: series(Math.min(n, 90), R.map((r) => ({ at: r.joinedAt }))),
    earningsSeries: series(Math.min(n, 90), E, (c) => c.amount), byLink, byKind,
  };
}

// ---------- Links and codes (F04) ----------
export async function listLinks(a) {
  const [links, clicks, refs, cs] = await Promise.all([Links().find({ affiliateId: a._id }, { sort: { createdAt: -1 } }), Clicks().find({ affiliateId: a._id }), Referrals().find({ affiliateId: a._id }), Commissions().find({ affiliateId: a._id })]);
  return links.map((l) => ({
    ...l, clicks: clicks.filter((c) => c.linkId === l._id).length, signups: refs.filter((r) => r.linkId === l._id).length,
    conversions: refs.filter((r) => r.linkId === l._id && r.status === 'converted').length,
    earnings: money(cs.filter((c) => c.linkId === l._id && c.status !== 'reversed').reduce((s, c) => s + c.amount, 0)), main: l.slug === a.code,
  }));
}
export const LINK_TARGETS = [
  ['/', 'Home page'], ['/astrologers', 'Talk to an astrologer'], ['/wallet', 'Wallet recharge'], ['/shop', 'Shop'], ['/horoscope', 'Daily horoscope'], ['/live', 'Live sessions'], ['/book', 'Book a session'], ['/sign-in', 'Sign up page'],
];
export async function createLink(a, body = {}) {
  const name = String(body.name || '').trim().slice(0, 60);
  const target = LINK_TARGETS.some(([p]) => p === body.target) ? body.target : '/';
  if (name.length < 2) throw Object.assign(err(400, 'Give the link a name'), { fields: { name: 'Give the link a name, for example "YouTube description"' } });
  if ((await Links().count({ affiliateId: a._id })) >= 50) throw err(400, 'You can have up to 50 links');
  let slug = String(body.slug || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (slug) {
    if (slug.length < 4 || slug.length > 24) throw Object.assign(err(400, 'Code must be 4 to 24 letters, numbers or dashes'), { fields: { slug: 'Use 4 to 24 letters, numbers or dashes' } });
    if (await Links().findOne({ slug })) throw Object.assign(err(409, 'That code is taken'), { fields: { slug: 'That code is taken. Try another.' } });
  } else {
    do { slug = a.code + '-' + crypto.randomBytes(2).toString('hex').toUpperCase(); } while (await Links().findOne({ slug }));
  }
  return Links().insert({ affiliateId: a._id, slug, name, target, archived: false, createdAt: now() });
}
export async function updateLink(a, id, body = {}) {
  const l = await Links().findOne({ _id: id, affiliateId: a._id });
  if (!l) return null;
  if (l.slug === a.code && body.archived) throw err(400, 'Your main link cannot be archived');
  const patch = {};
  if (typeof body.archived === 'boolean') patch.archived = body.archived;
  if (body.name) patch.name = String(body.name).trim().slice(0, 60);
  return Links().update(l._id, patch);
}

// ---------- Referrals (F05) and earnings (F06) ----------
export async function listReferrals(a, { status, q } = {}) {
  const links = await linkMap(a._id);
  let rows = await Referrals().find({ affiliateId: a._id }, { sort: { joinedAt: -1 } });
  if (status === 'registered' || status === 'converted') rows = rows.filter((r) => r.status === status);
  if (status === 'expired') rows = rows.filter((r) => new Date(r.expiresAt) < now());
  if (q) rows = rows.filter((r) => r.name.toLowerCase().includes(String(q).toLowerCase()));
  const cs = await Commissions().find({ affiliateId: a._id });
  return rows.map((r) => ({ ...r, link: links[r.linkId]?.name || '—', earned: money(cs.filter((c) => c.referralId === r._id && c.status !== 'reversed').reduce((s, c) => s + c.amount, 0)), expired: new Date(r.expiresAt) < now() }));
}
export async function listCommissions(a, { status, kind } = {}) {
  await mature(a._id);
  const refs = Object.fromEntries((await Referrals().find({ affiliateId: a._id })).map((r) => [r._id, r]));
  let rows = await Commissions().find({ affiliateId: a._id }, { sort: { at: -1 } });
  if (status) rows = rows.filter((c) => c.status === status);
  if (kind) rows = rows.filter((c) => c.kind === kind);
  return { balances: await balances(a._id), rows: rows.map((c) => ({ ...c, referral: refs[c.referralId]?.name || '—' })) };
}

// ---------- Withdrawals (F08, J6) ----------
export async function listWithdrawals(a) {
  const rules = await getRules();
  return {
    balances: await balances(a._id), rows: await Withdrawals().find({ affiliateId: a._id }, { sort: { requestedAt: -1 } }),
    rules: pick(rules, ['minWithdrawal', 'tdsPct', 'holdDays']), payoutReady: a.kycStatus === 'verified' && !!a.bank?.account,
    kycStatus: a.kycStatus, account: a.bank?.account ? (a.bank.bankName || 'Bank') + ' •••• ' + a.bank.account.slice(-4) : null,
  };
}
export async function requestWithdrawal(a, { amount } = {}) {
  const rules = await getRules();
  const amt = money(Number(amount));
  if (a.kycStatus !== 'verified' || !a.bank?.account) throw err(400, 'Add and verify your bank account and PAN before withdrawing');
  const bal = await balances(a._id);
  if (!Number.isFinite(amt) || amt < rules.minWithdrawal) throw Object.assign(err(400, `The minimum withdrawal is ₹${rules.minWithdrawal}`), { fields: { amount: `Enter at least ₹${rules.minWithdrawal}` } });
  if (amt > bal.available) throw Object.assign(err(400, 'Amount is more than your available balance'), { fields: { amount: 'You can withdraw up to ₹' + bal.available.toLocaleString('en-IN') } });
  const open = (await Withdrawals().find({ affiliateId: a._id })).some((w) => w.status === 'requested' || w.status === 'approved');
  if (open) throw err(400, 'You already have a withdrawal in process. Wait for it to be paid first.');
  const tds = money((amt * rules.tdsPct) / 100);
  const w = await Withdrawals().insert({ affiliateId: a._id, amount: amt, tds, net: money(amt - tds), account: (a.bank.bankName || 'Bank') + ' •••• ' + a.bank.account.slice(-4), status: 'requested', requestedAt: now() });
  await sendEmail(a.email, 'withdrawal_requested', w);
  return w;
}

// ---------- Profile, bank and payout details (F09, AFF-01) ----------
export async function getProfile(a) { return publicAffiliate(a); }
export async function updateProfile(a, body = {}) {
  const patch = {}, fields = {};
  if ('name' in body) { const n = String(body.name).trim(); if (n.length < 2) fields.name = 'Enter your full name'; else patch.name = n; }
  if ('phone' in body) { const p = String(body.phone).replace(/\D/g, ''); if (p && !/^[6-9]\d{9}$/.test(p)) fields.phone = 'Enter a 10-digit Indian mobile number'; else patch.phone = p; }
  if ('channel' in body) patch.channel = String(body.channel).slice(0, 200);
  if ('audience' in body) patch.audience = String(body.audience).slice(0, 40);
  let payoutChanged = false;
  if ('pan' in body) { const p = String(body.pan).trim().toUpperCase(); if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(p)) fields.pan = 'PAN looks like ABCDE1234F'; else if (p !== a.pan) { patch.pan = p; payoutChanged = true; } }
  if (body.bank) {
    const b = body.bank, acct = String(b.account || '').replace(/\s/g, ''), ifsc = String(b.ifsc || '').trim().toUpperCase();
    if (String(b.holder || '').trim().length < 2) fields.holder = 'Enter the account holder name';
    if (!/^\d{9,18}$/.test(acct)) fields.account = 'Account number is 9 to 18 digits';
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) fields.ifsc = 'IFSC looks like HDFC0001234';
    if (!fields.holder && !fields.account && !fields.ifsc) { patch.bank = { holder: String(b.holder).trim(), account: acct, ifsc, bankName: String(b.bankName || ifsc.slice(0, 4)).trim() }; payoutChanged = true; }
  }
  if (Object.keys(fields).length) throw Object.assign(err(400, 'Please fix the highlighted fields'), { fields });
  const merged = { ...a, ...patch };
  // Any change to payout details sends them back for verification (Q9 assumption).
  if (payoutChanged && merged.pan && merged.bank?.account) patch.kycStatus = 'submitted';
  return publicAffiliate(await Affiliates().update(a._id, patch));
}

// ---------- Support (F10, SUP-01) ----------
export async function listTickets(a) { return Tickets().find({ affiliateId: a._id }, { sort: { at: -1 } }); }
export async function createTicket(a, body = {}) {
  const subject = String(body.subject || '').trim(), message = String(body.message || '').trim();
  const fields = {};
  if (subject.length < 4) fields.subject = 'Add a short subject';
  if (message.length < 10) fields.message = 'Tell us a little more (at least 10 characters)';
  if (Object.keys(fields).length) throw Object.assign(err(400, 'Please fix the highlighted fields'), { fields });
  const topics = ['Payouts', 'Commission', 'Links and tracking', 'Account', 'Other'];
  return Tickets().insert({ affiliateId: a._id, number: 'AF-' + String(Date.now()).slice(-6), topic: topics.includes(body.topic) ? body.topic : 'Other', subject, message, status: 'open', replies: [], at: now() });
}

// ---------- Admin (AFF-07, ADM-09, screens D19, D20, D40-D42) ----------
export function checkAdmin(key) {
  // Demo key until the real ADMIN_KEY is set in the server environment (user decision 2026-12-22).
  const want = process.env.ADMIN_KEY || 'demo-admin';
  const a = Buffer.from(String(key || '')), b = Buffer.from(want);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw err(401, 'Admin key is incorrect');
  return adminKeyMode();
}
// With the public demo key, PAN and bank numbers are hidden so the known key cannot expose real records.
const hidePan = (pan) => (pan ? pan.slice(0, 2) + '•••••' + pan.slice(-1) : '');
// The demo key may only read and change sample accounts (emails on example.com).
const isSample = (email) => /@example\.com$/i.test(String(email || ''));
const hideEmail = (e) => { const [u, d] = String(e || '').split('@'); return d ? u.slice(0, 1) + '•••@' + d : ''; };
async function guardDemo(mode, affiliateId) {
  if (mode !== 'demo') return;
  const a = affiliateId && (await Affiliates().findOne({ _id: affiliateId }));
  if (a && !isSample(a.email)) throw err(403, 'The demo admin key can only change sample accounts. Set the real ADMIN_KEY to manage real affiliates.');
}
export async function adminOverview(keyMode = 'live') {
  await ready();
  const affs = await Affiliates().find({}, { sort: { joinedAt: -1 } });
  const rows = [];
  for (const a of affs) {
    const [bal, refs] = await Promise.all([balances(a._id), Referrals().find({ affiliateId: a._id })]);
    const pub = publicAffiliate(a);
    if (keyMode === 'demo' && !isSample(pub.email)) pub.email = hideEmail(pub.email);
    if (keyMode === 'demo') { pub.pan = hidePan(pub.pan); if (pub.bank) pub.bank = { bankName: pub.bank.bankName, account: pub.bank.account, ifsc: pub.bank.ifsc ? pub.bank.ifsc.slice(0, 4) + '•••••••' : undefined }; }
    rows.push({ ...pub, balances: bal, referrals: refs.length, conversions: refs.filter((r) => r.status === 'converted').length });
  }
  const ws = await Withdrawals().find({}, { sort: { requestedAt: -1 } });
  const names = Object.fromEntries(affs.map((a) => [a._id, a.name]));
  const sample = Object.fromEntries(affs.map((a) => [a._id, isSample(a.email)]));
  return { affiliates: rows.map((a) => ({ ...a, sample: sample[a._id] })), withdrawals: ws.map((w) => ({ ...w, affiliate: names[w.affiliateId] || '—', sample: sample[w.affiliateId] })), rules: await getRules(), modes: { email: emailMode(), payout: payoutMode(), adminKey: adminKeyMode() } };
}
export async function adminUpdateAffiliate(id, body = {}, mode = 'live') {
  await ready();
  await guardDemo(mode, id);
  const patch = {};
  if (['pending', 'active', 'suspended', 'rejected'].includes(body.status)) patch.status = body.status;
  if (['not_submitted', 'submitted', 'verified', 'rejected'].includes(body.kycStatus)) patch.kycStatus = body.kycStatus;
  if (typeof body.note === 'string') patch.note = body.note.slice(0, 300);
  const a = await Affiliates().update(id, patch);
  if (a && patch.kycStatus === 'verified') await sendEmail(a.email, 'payout_details_verified', { name: a.name.split(' ')[0] });
  if (a && patch.kycStatus === 'rejected') await sendEmail(a.email, 'payout_details_rejected', { name: a.name.split(' ')[0], note: a.note || 'details did not match' });
  return a;
}
export async function adminSetRules(body = {}, mode = 'live') {
  if (mode === 'demo' && (await Affiliates().find({})).some((a) => !isSample(a.email))) throw err(403, 'Real affiliates exist, so commission rules can only be changed with the real ADMIN_KEY.');
  const cur = await getRules(), next = { ...cur };
  const num = (k, lo, hi) => { if (k in body) { const v = Number(body[k]); if (!Number.isFinite(v) || v < lo || v > hi) throw err(400, `${k} must be between ${lo} and ${hi}`); next[k] = v; } };
  num('rechargePct', 0, 50); num('orderPct', 0, 50); num('firstRechargeBonus', 0, 5000); num('firstRechargeMin', 0, 50000);
  num('windowMonths', 1, 120); num('cookieDays', 1, 365); num('holdDays', 0, 60); num('minWithdrawal', 100, 100000); num('tdsPct', 0, 30);
  if ('autoApprove' in body) next.autoApprove = !!body.autoApprove;
  if (Array.isArray(body.tiers)) next.tiers = body.tiers.slice(0, 6).map((t) => ({ name: String(t.name || 'Tier').slice(0, 20), minConversions: Math.max(0, Number(t.minConversions) | 0), bonusPct: Math.min(20, Math.max(0, Number(t.bonusPct) || 0)) }));
  const s = await Settings().findOne({ key: 'rules' });
  if (s) await Settings().update(s._id, { value: next }); else await Settings().insert({ key: 'rules', value: next });
  return next;
}
export async function adminDecideWithdrawal(id, { action, reason, reference } = {}, mode = 'live') {
  await ready();
  const w = await Withdrawals().findOne({ _id: id });
  if (!w) return null;
  await guardDemo(mode, w.affiliateId);
  const flow = { approve: ['requested', 'approved'], reject: ['requested', 'rejected'], pay: ['approved', 'paid'] };
  const step = flow[action];
  if (!step) throw err(400, 'Action must be approve, reject or pay');
  if (w.status !== step[0]) throw err(400, `Only a ${step[0]} withdrawal can be ${action === 'pay' ? 'marked paid' : action + 'd'}`);
  if (action === 'reject' && !String(reason || '').trim()) throw err(400, 'Give a reason for rejecting');
  let ref = w.reference, provider = w.provider;
  if (action === 'pay') {
    if (reference) { ref = String(reference).trim().slice(0, 40); provider = 'manual'; } // paid outside the system, admin types the UTR
    else { const t = await sendPayout({ amount: w.net, account: w.account }); ref = t.reference; provider = t.mode; }
  }
  const out = await Withdrawals().update(id, { status: step[1], decidedAt: now(), reason: action === 'reject' ? String(reason).trim() : w.reason, reference: ref, provider });
  const a = await Affiliates().findOne({ _id: w.affiliateId });
  if (a) await sendEmail(a.email, 'withdrawal_' + step[1], out);
  return out;
}
export async function adminOutbox(mode = 'live') {
  await ready();
  const rows = (await col('AffiliateOutbox').find({}, { sort: { at: -1 } })).slice(0, 100);
  if (mode !== 'demo') return rows;
  // With the demo key, emails to real people are listed without their content (reset links included).
  return rows.map((m) => (isSample(m.to) ? m : { ...m, to: hideEmail(m.to), body: 'Hidden with the demo admin key. Set the real ADMIN_KEY to read emails sent to real affiliates.' }));
}

// Admin: referral links and codes across affiliates (SOW D step 17).
export async function adminLinks() {
  await ready();
  const [affs, links, clicks, refs] = await Promise.all([Affiliates().find({}), Links().find({}, { sort: { createdAt: -1 } }), Clicks().find({}), Referrals().find({})]);
  const names = Object.fromEntries(affs.map((a) => [a._id, a]));
  return links.map((l) => ({ ...l, affiliate: names[l.affiliateId]?.name || '—', main: names[l.affiliateId]?.code === l.slug, clicks: clicks.filter((c) => c.linkId === l._id).length, signups: refs.filter((r) => r.linkId === l._id).length, conversions: refs.filter((r) => r.linkId === l._id && r.status === 'converted').length }));
}
export async function adminUpdateLink(id, { archived } = {}, mode = 'live') {
  await ready();
  const l = await Links().findOne({ _id: id });
  if (!l) return null;
  await guardDemo(mode, l.affiliateId);
  if (typeof archived !== 'boolean') throw err(400, 'archived must be true or false');
  return Links().update(id, { archived });
}
// Admin: commissions and deductions (SOW D step 14).
export async function adminCommissions({ status } = {}) {
  await ready();
  for (const a of await Affiliates().find({})) await mature(a._id);
  const [affs, refs] = await Promise.all([Affiliates().find({}), Referrals().find({})]);
  const names = Object.fromEntries(affs.map((a) => [a._id, a.name])), rn = Object.fromEntries(refs.map((r) => [r._id, r.name]));
  let rows = await Commissions().find(status ? { status } : {}, { sort: { at: -1 } });
  return rows.slice(0, 300).map((c) => ({ ...c, affiliate: names[c.affiliateId] || '—', referral: rn[c.referralId] || '—' }));
}
export async function adminReverseCommission(id, { note } = {}, mode = 'live') {
  await ready();
  const c = await Commissions().findOne({ _id: id });
  if (!c) return null;
  await guardDemo(mode, c.affiliateId);
  if (c.status === 'reversed') throw err(400, 'Already reversed');
  if (!String(note || '').trim()) throw err(400, 'Give a reason for reversing');
  // Available commission may already be withdrawn; reversing it can take the balance below zero, which later commission offsets.
  return Commissions().update(id, { status: 'reversed', note: String(note).trim().slice(0, 200) });
}
// Admin: payout records with tax data for filing (SOW D step 14, ADM-09).
export async function adminPayoutExport(keyMode = 'live') {
  await ready();
  const affs = Object.fromEntries((await Affiliates().find({})).map((a) => [a._id, a]));
  return (await Withdrawals().find({}, { sort: { requestedAt: -1 } })).map((w) => ({ ...w, affiliate: affs[w.affiliateId]?.name || '—', email: keyMode === 'demo' && !isSample(affs[w.affiliateId]?.email) ? hideEmail(affs[w.affiliateId]?.email) : affs[w.affiliateId]?.email || '', pan: keyMode === 'demo' ? hidePan(affs[w.affiliateId]?.pan) : affs[w.affiliateId]?.pan || '' }));
}

// ---------- Affiliate inside the user's own account (profile section) ----------
// A signed-in website user can join as an affiliate / influencer without a separate
// sign-up. The affiliate is linked by userId; the website session opens the dashboard.
async function summaryFor(a) {
  const d = await dashboard(a);
  return { joined: true, token: signToken(a._id), affiliate: d.affiliate, balances: d.balances, last30: d.last30, tier: d.tier, totals: d.totals, rules: d.rules, checklist: d.checklist };
}
export async function getForUser(user) {
  await ready();
  const a = await Affiliates().findOne({ userId: String(user.id) });
  if (!a) {
    const r = await getRules();
    return { joined: false, user: { name: user.name, email: user.email || '', phone: user.phone || '' }, programme: pick(r, ['rechargePct', 'orderPct', 'firstRechargeBonus', 'windowMonths', 'holdDays', 'minWithdrawal', 'autoApprove']) };
  }
  if (a.status === 'suspended' || a.status === 'rejected') return { joined: true, blocked: true, status: a.status };
  return summaryFor(a);
}
export async function joinAsUser(user, body = {}) {
  await ready();
  if (await Affiliates().findOne({ userId: String(user.id) })) return getForUser(user);
  const email = String(body.email || user.email || '').trim().toLowerCase();
  const fields = {};
  if (!EMAIL.test(email)) fields.email = 'Enter the email for payout and programme updates';
  if (!body.agree) fields.agree = 'Accept the affiliate terms to continue';
  if (Object.keys(fields).length) throw Object.assign(err(400, 'Please fix the highlighted fields'), { fields });
  if (await Affiliates().findOne({ email })) throw Object.assign(err(409, 'An affiliate account already uses this email'), { fields: { email: 'An affiliate account already uses this email. Use another one, or sign in to that account from the affiliate page.' } });
  const rules = await getRules();
  const name = String(user.name || 'Affiliate').trim();
  const code = await uniqueCode(name);
  const type = ['influencer', 'user', 'astrologer'].includes(body.type) ? body.type : 'user';
  const phone = String(user.phone || '').replace(/\D/g, '').slice(-10);
  const a = await Affiliates().insert({
    name, email, phone, passwordHash: null, type, channel: String(body.channel || '').slice(0, 200), audience: String(body.audience || '').slice(0, 40),
    code, status: rules.autoApprove ? 'active' : 'pending', kycStatus: 'not_submitted', bank: {}, userId: String(user.id), joinedAt: now(),
  });
  await Links().insert({ affiliateId: a._id, slug: code, name: 'Main link', target: '/', archived: false, createdAt: now() });
  await sendEmail(a.email, 'welcome', { name: name.split(' ')[0], code, link: (body.origin || '') + '/r/' + code });
  return summaryFor(a);
}
