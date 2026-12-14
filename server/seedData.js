import * as M from './models/index.js';
import * as S from './data/sample.js';

// Inserts the prototype sample data. Skips if astrologers already exist, unless reset.
export async function seedDatabase({ reset = false } = {}) {
  if (reset) await Promise.all(Object.values(M).map((m) => m.deleteMany({})));
  else if (await M.Astrologer.estimatedDocumentCount()) return { skipped: true };

  const astros = await M.Astrologer.insertMany(S.astrologers);
  const bySlug = Object.fromEntries(astros.map((a) => [a.slug, a._id]));
  await M.Product.insertMany(S.products);
  const user = await M.User.create(S.demoUser);
  const u = { user: user._id };
  await M.WalletTransaction.insertMany(S.walletTransactions.map((t) => ({ ...t, ...u, date: new Date(t.date) })));
  await M.Consultation.insertMany(S.consultations.map((c) => ({ ...c, ...u, astrologer: bySlug[c.astrologer] })));
  await M.Booking.insertMany(S.bookings.map((b) => ({ ...b, ...u, astrologer: bySlug[b.astrologer] })));
  await M.Order.insertMany(S.orders.map((o) => ({ ...o, ...u, placedAt: new Date(o.placedAt) })));
  await M.Review.insertMany(S.reviews.map((r) => ({ ...r, astrologer: bySlug[r.astrologer], date: new Date(r.date) })));
  await M.Referral.insertMany(S.referrals.map((r) => ({ ...r, referrer: user._id, date: new Date(r.date) })));
  return { astrologers: astros.length, products: S.products.length, users: 1 };
}
