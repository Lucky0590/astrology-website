// API tests for the affiliate module (SOW section E), run on the in-memory store.
// npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

for (const k of Object.keys(process.env)) if (k === 'MONGODB_URI' || /^mongodb(\+srv)?:\/\//.test(process.env[k] || '')) delete process.env[k];
const { default: app } = await import('../server/app.js');

let server, base;
before(() => new Promise((r) => { server = app.listen(0, () => { base = `http://127.0.0.1:${server.address().port}/api`; r(); }); }));
after(() => new Promise((r) => server.close(r)));

const call = async (path, { method = 'GET', body, token, admin } = {}) => {
  const headers = { 'content-type': 'application/json' };
  if (token) headers.authorization = 'Bearer ' + token;
  if (admin) headers['x-admin-key'] = admin;
  const r = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json() };
};
const ADMIN = 'demo-admin';
let token, me;

test('Step 1: registration validates input and returns a session', async () => {
  const bad = await call('/affiliate/auth/register', { method: 'POST', body: { name: 'A', email: 'x', password: 'short' } });
  assert.equal(bad.status, 400);
  assert.ok(bad.body.fields.email && bad.body.fields.password && bad.body.fields.agree);
  const ok = await call('/affiliate/auth/register', { method: 'POST', body: { name: 'Kavita Sharma', email: 'kavita@example.com', password: 'stars2026', agree: true, type: 'astrologer' } });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);
  assert.equal(ok.body.affiliate.passwordHash, undefined, 'password hash never leaves the server');
  token = ok.body.token; me = ok.body.affiliate;
  const dup = await call('/affiliate/auth/register', { method: 'POST', body: { name: 'Kavita S', email: 'KAVITA@example.com', password: 'stars2026', agree: true } });
  assert.equal(dup.status, 409);
});

test('Step 1: secure login rejects wrong passwords, tampered tokens and old sessions', async () => {
  assert.equal((await call('/affiliate/auth/login', { method: 'POST', body: { email: 'kavita@example.com', password: 'nope1234' } })).status, 401);
  assert.equal((await call('/affiliate/me', { token: token.slice(0, -2) + 'xx' })).status, 401);
  assert.equal((await call('/affiliate/me')).status, 401);
  const ch = await call('/affiliate/auth/password', { method: 'PUT', token, body: { current: 'stars2026', next: 'moon2027x' } });
  assert.equal(ch.status, 200);
  assert.equal((await call('/affiliate/me', { token })).status, 401, 'old session is signed out');
  token = ch.body.token;
  assert.equal((await call('/affiliate/me', { token })).status, 200);
  const li = await call('/affiliate/auth/login', { method: 'POST', body: { email: 'kavita@example.com', password: 'moon2027x' } });
  assert.equal(li.status, 200);
});

test('Step 1: profile management validates PAN and bank and masks the account', async () => {
  const bad = await call('/affiliate/profile', { method: 'PUT', token, body: { pan: '123', bank: { holder: '', account: '1', ifsc: 'x' } } });
  assert.equal(bad.status, 400);
  const ok = await call('/affiliate/profile', { method: 'PUT', token, body: { pan: 'ABCPS1234K', bank: { holder: 'Kavita Sharma', account: '123456789012', ifsc: 'SBIN0001234', bankName: 'SBI' } } });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.kycStatus, 'submitted');
  assert.match(ok.body.bank.account, /^•••• 9012$/);
});

test('Step 2: unique links and codes, sharing and tracking', async () => {
  const links = await call('/affiliate/links', { token });
  assert.equal(links.body.code, me.code);
  const made = await call('/affiliate/links', { method: 'POST', token, body: { name: 'Telegram channel', target: '/wallet', slug: 'kavita-tg' } });
  assert.equal(made.body.slug, 'KAVITA-TG');
  assert.equal((await call('/affiliate/links', { method: 'POST', token, body: { name: 'Again', slug: 'KAVITA-TG' } })).status, 409);
  const click = await call('/affiliate/track/click', { method: 'POST', body: { code: 'kavita-tg' } });
  assert.deepEqual([click.body.ok, click.body.target], [true, '/wallet']);
  assert.equal((await call('/affiliate/track/click', { method: 'POST', body: { code: 'NOPE' } })).body.ok, false);
});

test('Steps 2 and 3: referred sign-up, conversion and commission', async () => {
  const at = await call('/referrals/attribute', { method: 'POST', body: { code: 'KAVITA-TG', clickedAt: new Date().toISOString(), name: 'Priya Nair' } });
  assert.equal(at.body.attributed, true);
  assert.equal((await call('/referrals/attribute', { method: 'POST', body: { code: 'ANANYA' } })).body.reason, 'already_attributed', 'first link wins');
  await call('/wallet/recharge', { method: 'POST', body: { amount: 500 } });
  const refs = await call('/affiliate/referrals', { token });
  assert.equal(refs.body.length, 1);
  assert.equal(refs.body[0].status, 'converted');
  assert.equal(refs.body[0].name, 'Priya N.', 'referred names are masked');
  const cs = await call('/affiliate/commissions', { token });
  assert.deepEqual(cs.body.rows.map((c) => [c.kind, c.amount, c.status]).sort(), [['first_recharge', 50, 'pending'], ['recharge', 50, 'pending']]);
  assert.equal(cs.body.balances.pending, 100);
});

test('Step 4: performance dashboard and reports', async () => {
  const d = await call('/affiliate/dashboard', { token });
  assert.deepEqual([d.body.totals.referrals, d.body.totals.registrations, d.body.totals.conversions], [1, 1, 1], 'one link visit, one sign-up, one conversion');
  assert.equal(d.body.totals.earnings, 100);
  assert.ok(d.body.activity.length >= 2);
  const r = await call('/affiliate/reports?days=30', { token });
  assert.equal(r.body.totals.clicks, 1);
  assert.equal(r.body.byLink.find((l) => l.slug === 'KAVITA-TG').conversions, 1);
});

test('Step 5: withdrawal rules and admin payout management', async () => {
  const blocked = await call('/affiliate/withdrawals', { method: 'POST', token, body: { amount: 500 } });
  assert.equal(blocked.status, 400, 'needs verified payout details');
  const demo = await call('/affiliate/auth/login', { method: 'POST', body: { email: 'demo.affiliate@example.com', password: 'Affiliate@2026' } });
  const t2 = demo.body.token;
  const w = await call('/affiliate/withdrawals', { token: t2 });
  assert.ok(w.body.balances.available >= 500);
  assert.equal((await call('/affiliate/withdrawals', { method: 'POST', token: t2, body: { amount: 100 } })).status, 400, 'minimum applies');
  const req = await call('/affiliate/withdrawals', { method: 'POST', token: t2, body: { amount: 500 } });
  assert.deepEqual([req.body.tds, req.body.net], [10, 490]);
  assert.equal((await call('/affiliate/admin/overview', { admin: 'wrong' })).status, 401);
  assert.equal((await call(`/affiliate/admin/withdrawals/${req.body._id}`, { method: 'POST', admin: ADMIN, body: { action: 'pay' } })).status, 400, 'must approve before paying');
  assert.equal((await call(`/affiliate/admin/withdrawals/${req.body._id}`, { method: 'POST', admin: ADMIN, body: { action: 'approve' } })).body.status, 'approved');
  const paid = await call(`/affiliate/admin/withdrawals/${req.body._id}`, { method: 'POST', admin: ADMIN, body: { action: 'pay' } });
  assert.equal(paid.body.status, 'paid');
  assert.match(paid.body.reference, /^DEMO-UTR\d+$/, 'dummy payout provider');
  const exp = await call('/affiliate/admin/payouts', { admin: ADMIN });
  const row = exp.body.find((x) => x._id === req.body._id);
  assert.match(row.pan, /^AB•••••K$/, 'demo admin key hides PAN');
});

test('Admin: affiliates, links, commission rules and reversals', async () => {
  const ov = await call('/affiliate/admin/overview', { admin: ADMIN });
  const k = ov.body.affiliates.find((a) => a.email === 'kavita@example.com');
  assert.equal((await call(`/affiliate/admin/affiliates/${k._id}`, { method: 'PATCH', admin: ADMIN, body: { kycStatus: 'verified' } })).body.kycStatus, 'verified');
  const links = await call('/affiliate/admin/links', { admin: ADMIN });
  const tg = links.body.find((l) => l.slug === 'KAVITA-TG');
  await call(`/affiliate/admin/links/${tg._id}`, { method: 'PATCH', admin: ADMIN, body: { archived: true } });
  assert.equal((await call('/affiliate/track/click', { method: 'POST', body: { code: 'KAVITA-TG' } })).body.ok, false, 'disabled link stops tracking');
  const rules = await call('/affiliate/admin/rules', { method: 'PUT', admin: ADMIN, body: { rechargePct: 12 } });
  assert.equal(rules.body.rechargePct, 12);
  assert.equal((await call('/affiliate/admin/rules', { method: 'PUT', admin: ADMIN, body: { rechargePct: 90 } })).status, 400);
  const cs = await call('/affiliate/admin/commissions', { admin: ADMIN });
  const mine = cs.body.find((c) => c.affiliate === 'Kavita Sharma' && c.kind === 'recharge');
  assert.equal((await call(`/affiliate/admin/commissions/${mine._id}/reverse`, { method: 'POST', admin: ADMIN, body: {} })).status, 400, 'needs a reason');
  assert.equal((await call(`/affiliate/admin/commissions/${mine._id}/reverse`, { method: 'POST', admin: ADMIN, body: { note: 'Refunded' } })).body.status, 'reversed');
  assert.equal((await call('/affiliate/commissions', { token })).body.balances.pending, 50);
  assert.equal((await call(`/affiliate/admin/affiliates/${k._id}`, { method: 'PATCH', admin: ADMIN, body: { status: 'suspended' } })).body.status, 'suspended');
  assert.equal((await call('/affiliate/dashboard', { token })).status, 403, 'suspended affiliates are locked out');
});

test('Dummy email: outbox, reset link only for sample accounts, reset signs in once', async () => {
  const real = await call('/affiliate/auth/forgot', { method: 'POST', body: { email: 'kavita@example.org' } });
  assert.equal(real.body.demoLink, undefined);
  await call('/affiliate/auth/register', { method: 'POST', body: { name: 'Real Person', email: 'real.person@gmail.test', password: 'abcd1234', agree: true } });
  const r1 = await call('/affiliate/auth/forgot', { method: 'POST', body: { email: 'real.person@gmail.test' } });
  assert.equal(r1.body.demoLink, undefined, 'never show a reset link for a real email on screen');
  const r2 = await call('/affiliate/auth/forgot', { method: 'POST', body: { email: 'demo.affiliate@example.com', origin: 'http://x' } });
  assert.match(r2.body.demoLink, /^http:\/\/x\/affiliate\/reset\?token=/);
  const token = decodeURIComponent(r2.body.demoLink.split('token=')[1]);
  assert.equal((await call('/affiliate/auth/reset', { method: 'POST', body: { token, password: 'short' } })).status, 400);
  const ok = await call('/affiliate/auth/reset', { method: 'POST', body: { token, password: 'NewStars2027' } });
  assert.ok(ok.body.token);
  assert.equal((await call('/affiliate/auth/reset', { method: 'POST', body: { token, password: 'Another2027' } })).status, 400, 'link works once');
  assert.equal((await call('/affiliate/auth/login', { method: 'POST', body: { email: 'demo.affiliate@example.com', password: 'NewStars2027' } })).status, 200);
  const box = await call('/affiliate/admin/outbox', { admin: ADMIN });
  const kinds = box.body.map((m) => m.template);
  for (const k of ['welcome', 'reset', 'password_changed', 'withdrawal_requested', 'withdrawal_approved', 'withdrawal_paid']) assert.ok(kinds.includes(k), k);
});

test('Demo admin key cannot read or change real accounts', async () => {
  const ov = await call('/affiliate/admin/overview', { admin: ADMIN });
  const real = ov.body.affiliates.find((a) => a.name === 'Real Person');
  assert.match(real.email, /^r•••@gmail\.test$/, 'real email hidden');
  assert.equal((await call(`/affiliate/admin/affiliates/${real._id}`, { method: 'PATCH', admin: ADMIN, body: { status: 'suspended' } })).status, 403);
  assert.equal((await call('/affiliate/admin/rules', { method: 'PUT', admin: ADMIN, body: { rechargePct: 11 } })).status, 403, 'rules locked once real affiliates exist');
  assert.equal((await call('/affiliate/admin/commissions/reverse', { method: 'POST', admin: ADMIN, body: { sourceRef: 'x' } })).status, 403);
  const links = await call('/affiliate/admin/links', { admin: ADMIN });
  const rl = links.body.find((l) => l.affiliate === 'Real Person');
  assert.equal((await call(`/affiliate/admin/links/${rl._id}`, { method: 'PATCH', admin: ADMIN, body: { archived: true } })).status, 403);
  const box = await call('/affiliate/admin/outbox', { admin: ADMIN });
  const resetToReal = box.body.filter((m) => m.template === 'reset' && !m.to.endsWith('@example.com'));
  assert.ok(resetToReal.length >= 1);
  for (const m of resetToReal) { assert.doesNotMatch(m.body, /token=/, 'reset link hidden'); assert.doesNotMatch(m.to, /real\.person/); }
  assert.ok(box.body.some((m) => m.template === 'reset' && m.to === 'demo.affiliate@example.com' && /token=/.test(m.body)), 'sample account emails stay readable');
  // The real key sees and manages everything.
  process.env.ADMIN_KEY = 'real-key-123';
  try {
    assert.equal((await call('/affiliate/admin/overview', { admin: ADMIN })).status, 401, 'demo key stops working once a real key is set');
    const full = await call('/affiliate/admin/outbox', { admin: 'real-key-123' });
    assert.ok(full.body.some((m) => m.to === 'real.person@gmail.test' && /token=/.test(m.body)));
    assert.equal((await call(`/affiliate/admin/affiliates/${real._id}`, { method: 'PATCH', admin: 'real-key-123', body: { status: 'active' } })).status, 200);
  } finally { delete process.env.ADMIN_KEY; }
});

test('Profile section: a website user joins as an affiliate in one step', async () => {
  const before = await call('/me/affiliate');
  assert.equal(before.status, 200);
  assert.equal(before.body.joined, false);
  assert.ok(before.body.programme.rechargePct > 0);
  const bad = await call('/me/affiliate/join', { method: 'POST', body: { email: 'nope' } });
  assert.equal(bad.status, 400);
  assert.ok(bad.body.fields.email && bad.body.fields.agree);
  const taken = await call('/me/affiliate/join', { method: 'POST', body: { email: 'kavita@example.com', agree: true } });
  assert.equal(taken.status, 409, 'an email already used by another affiliate is refused');
  const ok = await call('/me/affiliate/join', { method: 'POST', body: { agree: true, type: 'influencer', channel: 'instagram.com/priya' } });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.joined, true);
  assert.equal(ok.body.affiliate.type, 'influencer');
  assert.equal(ok.body.affiliate.hasPassword, false);
  assert.ok(ok.body.token && ok.body.affiliate.code);
  const again = await call('/me/affiliate/join', { method: 'POST', body: { agree: true } });
  assert.equal(again.body.affiliate._id, ok.body.affiliate._id, 'joining twice keeps one account');
  const dash = await call('/affiliate/dashboard', { token: ok.body.token });
  assert.equal(dash.status, 200, 'the same account opens the full affiliate dashboard');
  const login = await call('/affiliate/auth/login', { method: 'POST', body: { email: ok.body.affiliate.email, password: 'whatever1' } });
  assert.equal(login.status, 400);
  assert.match(login.body.error, /website account/);
  const set = await call('/affiliate/auth/password', { method: 'PUT', token: ok.body.token, body: { next: 'priya2027x' } });
  assert.equal(set.status, 200, 'a password can be set without a current one');
  assert.equal((await call('/affiliate/auth/login', { method: 'POST', body: { email: ok.body.affiliate.email, password: 'priya2027x' } })).status, 200);
});
