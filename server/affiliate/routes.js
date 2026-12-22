// /api/affiliate/* routes. Affiliate routes need a Bearer token from sign-in;
// admin routes need the x-admin-key header.
import express from 'express';
import * as A from './service.js';

const r = express.Router();
const send = (res, d) => (d == null ? res.status(404).json({ error: 'Not found' }) : res.json(d));
const fail = (res, e) => { if (!e.status) console.error(e); res.status(e.status || 500).json({ error: e.status ? e.message : 'Server error', fields: e.fields }); };
const open = (fn) => async (req, res) => { try { send(res, await fn(req)); } catch (e) { fail(res, e); } };
const auth = (fn) => async (req, res) => { try { const a = await A.authAffiliate(req.get('authorization')); send(res, await fn(a, req)); } catch (e) { fail(res, e); } };
const admin = (fn) => async (req, res) => { try { const mode = A.checkAdmin(req.get('x-admin-key')); send(res, await fn(req, mode)); } catch (e) { fail(res, e); } };

// Public: programme facts for the landing page (F01), sign-up and sign-in (F02), link tracking.
r.get('/programme', open(async () => { const x = await A.getRules(); return { rechargePct: x.rechargePct, orderPct: x.orderPct, firstRechargeBonus: x.firstRechargeBonus, firstRechargeMin: x.firstRechargeMin, windowMonths: x.windowMonths, cookieDays: x.cookieDays, holdDays: x.holdDays, minWithdrawal: x.minWithdrawal, tiers: x.tiers, autoApprove: x.autoApprove }; }));
r.post('/auth/register', open((q) => A.register(q.body)));
r.post('/auth/login', open((q) => A.login(q.body)));
r.post('/auth/forgot', open((q) => A.forgot(q.body)));
r.post('/auth/reset', open((q) => A.resetPassword(q.body)));
r.post('/track/click', open((q) => A.trackClick(q.body)));

// Signed-in affiliate (F03-F10).
r.get('/me', auth((a) => A.getProfile(a)));
r.get('/dashboard', auth((a) => A.dashboard(a)));
r.get('/links', auth(async (a) => ({ links: await A.listLinks(a), targets: A.LINK_TARGETS, code: a.code })));
r.post('/links', auth((a, q) => A.createLink(a, q.body)));
r.patch('/links/:id', auth((a, q) => A.updateLink(a, q.params.id, q.body)));
r.get('/referrals', auth((a, q) => A.listReferrals(a, q.query)));
r.get('/commissions', auth((a, q) => A.listCommissions(a, q.query)));
r.get('/reports', auth((a, q) => A.reports(a, q.query)));
r.get('/withdrawals', auth((a) => A.listWithdrawals(a)));
r.post('/withdrawals', auth((a, q) => A.requestWithdrawal(a, q.body)));
r.get('/profile', auth((a) => A.getProfile(a)));
r.put('/profile', auth((a, q) => A.updateProfile(a, q.body)));
r.put('/auth/password', auth((a, q) => A.changePassword(a, q.body)));
r.get('/tickets', auth((a) => A.listTickets(a)));
r.post('/tickets', auth((a, q) => A.createTicket(a, q.body)));

// Super admin (AFF-07, ADM-09).
r.get('/admin/overview', admin((q, mode) => A.adminOverview(mode)));
r.patch('/admin/affiliates/:id', admin((q, m) => A.adminUpdateAffiliate(q.params.id, q.body, m)));
r.put('/admin/rules', admin((q, m) => A.adminSetRules(q.body, m)));
r.post('/admin/withdrawals/:id', admin((q, m) => A.adminDecideWithdrawal(q.params.id, q.body, m)));
r.get('/admin/links', admin(() => A.adminLinks()));
r.patch('/admin/links/:id', admin((q, m) => A.adminUpdateLink(q.params.id, q.body, m)));
r.get('/admin/commissions', admin((q) => A.adminCommissions(q.query)));
r.post('/admin/commissions/:id/reverse', admin((q, m) => A.adminReverseCommission(q.params.id, q.body, m)));
r.get('/admin/payouts', admin((q, mode) => A.adminPayoutExport(mode)));
r.get('/admin/outbox', admin((q, m) => A.adminOutbox(m)));
r.post('/admin/commissions/reverse', admin((q, m) => { if (m === 'demo') throw Object.assign(new Error('Bulk reversal needs the real ADMIN_KEY'), { status: 403 }); return A.reverseForSource(String(q.body?.sourceRef || ''), q.body?.note); }));

export default r;
