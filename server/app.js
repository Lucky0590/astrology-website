import express from 'express';
import * as store from './store.js';
import { dbEnvName, connect } from './db.js';
import affiliate from './affiliate/routes.js';

const app = express();
app.use(express.json());
const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).then((d) => (d === null ? res.status(404).json({ error: 'Not found' }) : res.json(d))).catch(next);

const r = express.Router();
r.get('/health', h(async () => {
  const out = { ok: true, data: store.mode(), env: dbEnvName() };
  if (out.env) { try { await connect(); out.connected = true; } catch (e) { out.connected = false; out.error = e.name; } }
  return out;
}));
r.get('/astrologers', h((q) => store.listAstrologers(q.query)));
r.get('/astrologers/:slug', h((q) => store.getAstrologer(q.params.slug)));
r.get('/products', h((q) => store.listProducts(q.query)));
r.get('/products/:slug', h((q) => store.getProduct(q.params.slug)));
r.get('/me', h(() => store.getMe()));
r.get('/wallet', h(() => store.getWallet()));
r.post('/wallet/recharge', h((q) => {
  const amount = Number(q.body?.amount);
  if (!Number.isFinite(amount) || amount < 50 || amount > 50000) throw Object.assign(new Error('Amount must be between ₹50 and ₹50,000'), { status: 400 });
  return store.recharge(Math.round(amount), q.body.method, q.body.coupon);
}));
r.get('/consultations', h(() => store.listConsultations()));
r.get('/bookings', h(() => store.listBookings()));
r.post('/bookings', h((q) => store.createBooking(q.body || {})));
r.get('/orders', h(() => store.listOrders()));
r.post('/orders', h((q) => store.createOrder(q.body || {})));
r.get('/referrals', h(() => store.getReferrals()));
// Seeker side of the affiliate loop (J7): remember who referred the signed-in user.
r.post('/referrals/attribute', h((q) => store.attributeAffiliate(q.body || {})));
// Affiliate / influencer from the user's own account (profile section).
r.get('/me/affiliate', h(() => store.myAffiliate()));
r.post('/me/affiliate/join', h((q) => store.joinAffiliate(q.body || {})));

app.use('/api/affiliate', affiliate);
app.use('/api', r);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => { if (!err.status) console.error(err); res.status(err.status || 500).json({ error: err.status ? err.message : 'Server error', fields: err.fields }); });

export default app;
