// Demo affiliate with 90 days of clicks, referrals, commission and payouts,
// so the dashboard has something to show. Sign in with the demo credentials below.
export const DEMO_AFFILIATE = { email: 'demo.affiliate@example.com', password: 'Affiliate@2026' };

const DAY = 864e5;
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
const NAMES = ['Rohit S.', 'Neha K.', 'Aditya P.', 'Sana M.', 'Vikram R.', 'Ishita G.', 'Karan B.', 'Divya N.', 'Manish T.', 'Pallavi D.', 'Arun V.', 'Shreya J.', 'Gaurav L.', 'Nisha A.', 'Harsh C.', 'Meghna S.', 'Tarun K.', 'Ritu P.', 'Yash M.', 'Anjali R.', 'Sameer H.', 'Kriti B.', 'Varun D.', 'Lakshmi I.', 'Nikhil O.', 'Swati E.', 'Abhinav F.', 'Preeti U.', 'Rajat W.', 'Simran Y.', 'Deepa Q.', 'Mohit Z.', 'Aarti S.', 'Kunal N.', 'Bhavna T.', 'Sahil G.', 'Tanya R.', 'Vivek M.', 'Rekha P.', 'Akash J.', 'Payal K.', 'Siddharth V.', 'Komal B.', 'Rahul D.', 'Jyoti L.', 'Naveen C.', 'Pooja A.', 'Imran H.'];

export async function seedAffiliates(col, { hashPassword, DEFAULT_RULES }) {
  const rand = rng(2026);
  const t0 = Date.now();
  const at = (daysAgo) => new Date(t0 - daysAgo * DAY - Math.floor(rand() * DAY * 0.9));
  const a = await col('Affiliate').insert({
    name: 'Ananya Rao', email: DEMO_AFFILIATE.email, phone: '9812345670', passwordHash: hashPassword(DEMO_AFFILIATE.password),
    type: 'influencer', channel: 'youtube.com/@ananyaspeaksstars', audience: '50k to 2 lakh', code: 'ANANYA', status: 'active',
    kycStatus: 'verified', pan: 'ABCPR1234K', bank: { holder: 'Ananya Rao', account: '50100234567890', ifsc: 'HDFC0001234', bankName: 'HDFC Bank' },
    joinedAt: new Date(t0 - 120 * DAY),
  });
  const linkDefs = [['ANANYA', 'Main link', '/', 120, 0.35], ['ANANYA-YT', 'YouTube description', '/astrologers', 95, 0.3], ['ANANYA-IG', 'Instagram bio', '/', 80, 0.22], ['ANANYA-DIWALI', 'Diwali recharge offer', '/wallet', 45, 0.13]];
  const links = [];
  for (const [slug, name, target, ago] of linkDefs) links.push(await col('AffiliateLink').insert({ affiliateId: a._id, slug, name, target, archived: false, createdAt: new Date(t0 - ago * DAY) }));
  const pickLink = () => { let x = rand(), i = 0; for (; i < linkDefs.length - 1; i++) { x -= linkDefs[i][4]; if (x < 0) break; } return links[i]; };

  const clicks = [];
  for (let d = 0; d < 90; d++) {
    const n = Math.round(14 + 10 * Math.sin(d / 6) + rand() * 12 + (d < 30 ? 8 : 0));
    for (let i = 0; i < n; i++) clicks.push({ affiliateId: a._id, linkId: pickLink()._id, at: at(d) });
  }
  await col('AffiliateClick').insertMany(clicks);

  const rules = DEFAULT_RULES;
  const comms = [];
  for (let i = 0; i < NAMES.length; i++) {
    const ago = Math.floor(rand() * 88) + 1, link = pickLink(), joinedAt = at(ago);
    const converts = rand() < 0.62, payments = [];
    if (converts) {
      let d = ago - Math.floor(rand() * Math.min(ago, 4));
      const first = [200, 500, 500, 1000, 200, 2000][Math.floor(rand() * 6)];
      payments.push(['recharge', first, d]);
      while (d > 3 && rand() < 0.55) { d -= Math.floor(rand() * 12) + 2; if (d < 0) break; payments.push([rand() < 0.75 ? 'recharge' : 'order', [100, 200, 500, 1000, 1499, 2499][Math.floor(rand() * 6)], d]); }
    }
    const spend = payments.reduce((s, p) => s + p[1], 0);
    const r = await col('AffiliateReferral').insert({
      affiliateId: a._id, linkId: link._id, userId: 'seed-user-' + i, name: NAMES[i], joinedAt, status: converts ? 'converted' : 'registered',
      firstPaidAt: converts ? new Date(t0 - payments[0][2] * DAY) : undefined, spend, expiresAt: new Date(joinedAt.getTime() + rules.windowMonths * 30 * DAY),
    });
    payments.forEach(([kind, amount, d], j) => {
      const when = new Date(t0 - d * DAY), availableAt = new Date(when.getTime() + rules.holdDays * DAY);
      const status = availableAt.getTime() <= t0 ? 'available' : 'pending';
      const base = { affiliateId: a._id, referralId: r._id, linkId: link._id, sourceRef: 'SEED-' + i + '-' + j, at: when, availableAt, status };
      if (j === 0) comms.push({ ...base, kind: 'first_recharge', base: amount, rate: 0, amount: rules.firstRechargeBonus, note: 'Qualifying first recharge' });
      const pct = kind === 'order' ? rules.orderPct : rules.rechargePct;
      comms.push({ ...base, kind, base: amount, rate: pct, amount: Math.round(amount * pct) / 100 });
    });
  }
  // One refunded recharge shows how reversals look.
  if (comms.length > 6) comms[6] = { ...comms[6], status: 'reversed', note: 'Refunded to the customer' };
  await col('Commission').insertMany(comms);

  // Past withdrawals use part of what had matured, so the demo balance stays positive.
  const matured = comms.filter((c) => c.status === 'available').reduce((s, c) => s + c.amount, 0);
  const p1 = Math.max(500, Math.floor((matured * 0.3) / 100) * 100), p2 = Math.max(500, Math.floor((matured * 0.25) / 100) * 100);
  const w = (amount, daysAgo, status, extra = {}) => ({ affiliateId: a._id, amount, tds: Math.round(amount * rules.tdsPct) / 100, net: amount - Math.round(amount * rules.tdsPct) / 100, account: 'HDFC Bank •••• 7890', status, requestedAt: new Date(t0 - daysAgo * DAY), decidedAt: status === 'requested' ? undefined : new Date(t0 - (daysAgo - 2) * DAY), ...extra });
  await col('Withdrawal').insertMany([
    w(p1, 62, 'paid', { reference: 'UTR4410298811' }), w(p2, 33, 'paid', { reference: 'UTR4410377120' }), w(800, 20, 'rejected', { reason: 'Bank account name did not match PAN. Fixed and verified since.' }),
  ]);
  await col('AffiliateTicket').insert({ affiliateId: a._id, number: 'AF-204811', topic: 'Commission', subject: 'Commission missing for a referral', message: 'A follower signed up from my Instagram link on Friday but I do not see them in Referrals.', status: 'answered', at: new Date(t0 - 9 * DAY), replies: [{ from: 'Affiliate support', text: 'They opened the link in Instagram\'s browser and signed up later in the app, so the link was not remembered. We have added them manually. Ask followers to open links in their phone browser.', at: new Date(t0 - 8 * DAY) }] });
  return { affiliate: a.email };
}
