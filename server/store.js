// Data access with two backends: MongoDB when MONGODB_URI is set, in-memory sample data otherwise.
import { connect, hasDb } from './db.js';
import * as M from './models/index.js';
import * as S from './data/sample.js';
import { seedDatabase } from './seedData.js';
import * as affiliate from './affiliate/service.js';

let seeded = false;
async function db() {
  await connect();
  if (!seeded) { await seedDatabase(); seeded = true; }
  return M;
}
const plain = (d) => JSON.parse(JSON.stringify(d));

// In-memory state (resets on restart).
const mem = { user: { ...S.demoUser, _id: 'demo' }, tx: S.walletTransactions.map((t, i) => ({ _id: 't' + i, ...t })), orders: [...S.orders], bookings: [...S.bookings] };

export const mode = () => (hasDb() ? 'mongodb' : 'memory');

export async function listAstrologers({ q, skill, language, status, sort } = {}) {
  let rows;
  if (hasDb()) {
    const m = await db(); const f = {};
    if (skill) f.skills = skill; if (language) f.languages = language; if (status) f.status = status;
    if (q) f.name = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    rows = plain(await m.Astrologer.find(f).lean());
  } else {
    rows = S.astrologers.filter((a) => (!skill || a.skills.includes(skill)) && (!language || a.languages.includes(language))
      && (!status || a.status === status) && (!q || a.name.toLowerCase().includes(q.toLowerCase())));
  }
  const sorters = { price: (a, b) => a.pricePerMinute - b.pricePerMinute, experience: (a, b) => b.experienceYears - a.experienceYears, rating: (a, b) => b.rating - a.rating };
  return rows.sort(sorters[sort] || sorters.rating);
}

export async function getAstrologer(slug) {
  if (!hasDb()) {
    const a = S.astrologers.find((x) => x.slug === slug); if (!a) return null;
    return { ...a, reviews: S.reviews.filter((r) => r.astrologer === slug) };
  }
  const m = await db(); const a = await m.Astrologer.findOne({ slug }).lean(); if (!a) return null;
  return plain({ ...a, reviews: await m.Review.find({ astrologer: a._id }).sort({ date: -1 }).lean() });
}

export async function listProducts({ category } = {}) {
  if (!hasDb()) return S.products.filter((p) => !category || p.category === category);
  const m = await db(); return plain(await m.Product.find(category ? { category } : {}).lean());
}
export async function getProduct(slug) {
  if (!hasDb()) return S.products.find((p) => p.slug === slug || p.sku === slug) || null;
  const m = await db(); return plain(await m.Product.findOne({ $or: [{ slug }, { sku: slug }] }).lean());
}

async function demoUser(m) { return m.User.findOne({ phone: S.demoUser.phone }); }

export async function getMe() {
  if (!hasDb()) return mem.user;
  const m = await db(); return plain(await demoUser(m));
}

export async function getWallet() {
  if (!hasDb()) return { balance: mem.user.walletBalance, transactions: mem.tx };
  const m = await db(); const u = await demoUser(m);
  return plain({ balance: u.walletBalance, transactions: await m.WalletTransaction.find({ user: u._id }).sort({ date: -1 }).lean() });
}

// Demo recharge: no real payment gateway yet, so it always succeeds.
const BONUS_PCT = { 100: 0, 200: 5, 500: 5, 1000: 10, 2000: 15, 5000: 20 };
export async function recharge(amount, method = 'UPI', coupon = '') {
  const bonus = Math.round(amount * ((BONUS_PCT[amount] || 0) / 100)) + (String(coupon).trim().toUpperCase() === 'FIRST50' ? 50 : 0);
  const add = amount + bonus;
  const t = { date: new Date().toISOString(), description: `Recharge ₹${amount}${bonus ? ` + ₹${bonus} bonus` : ''}`, amount: add, status: 'success', method, reference: 'TXN-' + String(Date.now()).slice(-8) };
  if (!hasDb()) { mem.user.walletBalance += add; mem.tx.unshift({ _id: 't' + Date.now(), ...t }); }
  else {
    const m = await db(); const u = await demoUser(m);
    await m.WalletTransaction.create({ ...t, user: u._id }); await m.User.updateOne({ _id: u._id }, { $inc: { walletBalance: add } });
  }
  // Affiliate commission is on the cash paid (not the bonus credit).
  await payAffiliate('recharge', amount, t.reference);
  return getWallet();
}

export async function listConsultations() {
  if (!hasDb()) return S.consultations.map((c) => ({ ...c, astrologer: S.astrologers.find((a) => a.slug === c.astrologer) }));
  const m = await db(); const u = await demoUser(m);
  return plain(await m.Consultation.find({ user: u._id }).populate('astrologer').sort({ startedAt: -1 }).lean());
}

export async function listBookings() {
  if (!hasDb()) return mem.bookings.map((b) => ({ ...b, astrologer: S.astrologers.find((a) => a.slug === b.astrologer) }));
  const m = await db(); const u = await demoUser(m);
  return plain(await m.Booking.find({ user: u._id }).populate('astrologer').sort({ slot: 1 }).lean());
}
export async function createBooking({ astrologer, type, slot, durationMinutes = 15, note }) {
  const a = await getAstrologer(astrologer); if (!a) throw Object.assign(new Error('Astrologer not found'), { status: 404 });
  const b = { astrologer, type, slot, durationMinutes, note, price: a.pricePerMinute * durationMinutes, status: 'confirmed' };
  if (!hasDb()) { mem.bookings.push(b); return { ...b, astrologer: a }; }
  const m = await db(); const u = await demoUser(m);
  return plain(await m.Booking.create({ ...b, user: u._id, astrologer: a._id }));
}

export async function listOrders() {
  if (!hasDb()) return mem.orders;
  const m = await db(); const u = await demoUser(m);
  return plain(await m.Order.find({ user: u._id }).sort({ placedAt: -1 }).lean());
}
export async function createOrder({ items = [], address }) {
  const lines = [];
  for (const it of items) {
    const p = await getProduct(it.sku); if (!p) throw Object.assign(new Error('Unknown product ' + it.sku), { status: 400 });
    lines.push({ sku: p.sku, name: p.name, qty: Math.max(1, it.qty | 0), price: p.price });
  }
  if (!lines.length) throw Object.assign(new Error('Cart is empty'), { status: 400 });
  const subtotal = lines.reduce((s, l) => s + l.qty * l.price, 0); const shipping = subtotal >= 999 ? 0 : 49;
  const o = { number: 'OD-' + String(Date.now()).slice(-5), items: lines, subtotal, shipping, total: subtotal + shipping, status: 'placed', placedAt: new Date().toISOString(), address };
  let saved = o;
  if (!hasDb()) mem.orders.unshift(o);
  else { const m = await db(); const u = await demoUser(m); saved = plain(await m.Order.create({ ...o, user: u._id })); }
  await payAffiliate('order', subtotal, o.number); // shipping is not commissionable
  return saved;
}

export async function getReferrals() {
  if (!hasDb()) return { code: mem.user.referralCode, referrals: S.referrals };
  const m = await db(); const u = await demoUser(m);
  return plain({ code: u.referralCode, referrals: await m.Referral.find({ referrer: u._id }).lean() });
}

// ---------- Affiliate hooks (J7) ----------
async function currentUserId() {
  if (!hasDb()) return String(mem.user._id);
  const m = await db(); const u = await demoUser(m); return String(u._id);
}
// A failed commission write must never fail the customer's payment.
async function payAffiliate(kind, amount, ref) {
  try { await affiliate.onPayment({ userId: await currentUserId(), kind, amount, ref }); } catch (e) { console.error('affiliate commission', e); }
}
export async function attributeAffiliate({ code, clickedAt, name }) {
  const me = await getMe();
  const out = await affiliate.attributeSignup({ userId: await currentUserId(), name: name || me?.name, phone: me?.phone, code, clickedAt });
  if (out.attributed && hasDb()) { const m = await db(); await m.User.updateOne({ phone: S.demoUser.phone }, { $set: { referredBy: 'affiliate:' + String(code).toUpperCase() } }); }
  else if (out.attributed) mem.user.referredBy = 'affiliate:' + String(code).toUpperCase();
  return out;
}

// Affiliate / influencer inside the user's profile section.
async function meForAffiliate() { const me = await getMe(); return { id: await currentUserId(), name: me?.name, email: me?.email, phone: me?.phone }; }
export async function myAffiliate() { return affiliate.getForUser(await meForAffiliate()); }
export async function joinAffiliate(body) { return affiliate.joinAsUser(await meForAffiliate(), body); }
