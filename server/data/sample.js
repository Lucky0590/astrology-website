// Sample data from the design prototype. Seeded into MongoDB on first run,
// and served from memory when no database is configured.
const P = (id) => `/assets/portraits/${id}.svg`;
const PHOTO = {
  AG: P('a4278589c96f4efe3c303aa7adc404d4'), AM: P('0c066e3c7f0d1dc847a10feae36d124a'), DS: P('14255a5a2ca70a58748462194b7886ee'),
  HB: P('b0ae02e499a6bdfe909f784d672ed8fe'), KN: P('031bf8b53702ae6b062ac865f2ba50ec'), KR: P('4130962faacc472d3781b8e8f844ce6d'),
  MI: P('97acd28043d8cfcb5e80e8449e8c1fab'), PM: P('4abbfd95cf9b4020d622bb0e8ecb4854'), PN: P('6ef30f0cab0fa81cf681682ab48b9bc8'),
  RF: P('2265c776d19d8acb428bb20a3850e5d3'), RN: P('f4b98b50407fd3cc6fdd8c8afb5bceed'), RS: P('3dc4bed28b7d2a09fac35f77eb8b1191'),
  SJ: P('91a2cf99cc43e93020186cde91648673'), SK: P('e44c3e3a0dccf8bb9f42f2b2485e92a6'), TK: P('1e77b93dca63246ffcbed2cbd9faa153'),
  VR: P('fea750c05f8d31c7ac5d05f0b16ead9e'),
};
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const split = (s) => s.split(',').map((x) => x.trim());

export const astrologers = [
  ['RS', 'Acharya Ravi Sharma', 'Vedic, KP', 'Hindi, English', 14, 4.9, 2184, 32, 'online'],
  ['MI', 'Dr. Meera Iyer', 'Numerology, Vastu', 'English, Tamil', 9, 4.8, 1326, 25, 'online'],
  ['SJ', 'Pandit Suresh Joshi', 'Vedic, Prashna', 'Hindi, Marathi', 22, 4.9, 3912, 48, 'busy'],
  ['TK', 'Tanvi Kapoor', 'Tarot', 'English, Hindi', 6, 4.7, 845, 18, 'online'],
  ['HB', 'Acharya Harish Bhat', 'Vedic, Palmistry', 'Kannada, Hindi', 17, 4.8, 1770, 36, 'offline'],
  ['SK', 'Sneha Kulkarni', 'Numerology, Tarot', 'Marathi, English', 8, 4.6, 602, 20, 'online'],
  ['AG', 'Anjali Ghosh', 'Tarot, Vastu', 'Bengali, English', 11, 4.7, 1104, 28, 'online'],
  ['VR', 'Venkat Rao', 'Vedic, KP', 'Telugu, English', 19, 4.8, 2450, 40, 'busy'],
  ['PM', 'Pooja Mehta', 'Numerology', 'Gujarati, Hindi', 5, 4.5, 318, 15, 'online'],
  ['KN', 'Kiran Nair', 'Vedic, Palmistry', 'Malayalam, English', 13, 4.7, 980, 30, 'offline'],
  ['DS', 'Deepak Saxena', 'Vedic, Prashna', 'Hindi', 25, 4.9, 4210, 55, 'online'],
  ['RF', 'Rukhsana Farooqui', 'Tarot', 'Urdu, Hindi, English', 7, 4.6, 540, 22, 'online'],
].map(([initials, name, skills, languages, experienceYears, rating, reviewCount, pricePerMinute, status]) => ({
  slug: slugify(name), initials, name, photo: PHOTO[initials] || PHOTO.PN,
  skills: split(skills), languages: split(languages), experienceYears, rating, reviewCount, pricePerMinute, status,
  kycVerified: true, bio: `${name} has ${experienceYears} years of experience in ${skills}.`,
}));

export const products = [
  ['p1', 'Yellow Sapphire (Pukhraj)', '5.25 ratti · Ceylon · lab certified', 'Gemstones', 18500, 21000, 4.8, 312, 'gem-y', 'Bestseller'],
  ['p2', 'Blue Sapphire (Neelam)', '4.5 ratti · Thai · lab certified', 'Gemstones', 24900, 27500, 4.7, 188, 'gem-b', ''],
  ['p3', 'Ruby (Manik)', '3.25 ratti · Burma · lab certified', 'Gemstones', 15600, 17200, 4.6, 141, 'gem-r', ''],
  ['p4', 'Emerald (Panna)', '4 ratti · Zambian · lab certified', 'Gemstones', 12800, 14000, 4.7, 96, 'gem-g', 'New'],
  ['p5', '5 Mukhi Rudraksha', 'Nepal bead · X-ray certified', 'Rudraksha', 1299, 1599, 4.8, 902, 'rud', 'Bestseller'],
  ['p6', 'Shree Yantra', 'Pure copper · 6 inch · energised', 'Yantras', 899, 1199, 4.6, 455, 'yan', ''],
  ['p7', 'Tiger Eye bracelet', '8 mm beads · adjustable', 'Bracelets', 749, 999, 4.5, 610, 'brc', ''],
  ['p8', 'Navagraha puja kit', '21 items · with guide', 'Puja kits', 1499, 1799, 4.7, 233, 'kit', ''],
  ['p9', 'Lal Kitab, Hindi and English', 'Hardcover · 412 pages', 'Books', 549, 650, 4.4, 77, 'book', ''],
].map(([sku, name, subtitle, category, price, mrp, rating, reviewCount, art, tag]) => ({
  sku, slug: slugify(name), name, subtitle, category, price, mrp, rating, reviewCount, art, tag, stock: 25,
}));

export const demoUser = {
  phone: '+91 98765 43210', name: 'Priya Sharma', email: 'priya@example.com', role: 'seeker',
  birth: { date: '1994-08-12', time: '06:40', place: 'Pune, Maharashtra' },
  walletBalance: 240, referralCode: 'PRIYA240', photo: PHOTO.PN,
};

export const walletTransactions = [
  { date: '2026-12-14', description: 'Chat with Acharya Ravi Sharma', amount: -230, status: 'success', method: 'Wallet', reference: 'CN-881442' },
  { date: '2026-12-12', description: 'Recharge ₹500 + ₹25 bonus', amount: 525, status: 'success', method: 'UPI · GPay', reference: 'TXN-55120934' },
  { date: '2026-12-10', description: 'Recharge ₹200', amount: 200, status: 'failed', method: 'Card ••4821', reference: 'TXN-55118802' },
  { date: '2026-12-02', description: 'Voice call with Dr. Meera Iyer', amount: -375, status: 'success', method: 'Wallet', reference: 'CN-879310' },
  { date: '2026-11-28', description: 'Refund: cancelled booking BK-26-4120', amount: 1061, status: 'success', method: 'Wallet', reference: 'RF-11042' },
  { date: '2026-11-22', description: 'Welcome credit', amount: 50, status: 'success', method: 'Promo', reference: 'PR-WELCOME' },
];

export const consultations = [
  { astrologer: 'acharya-ravi-sharma', mode: 'chat', startedAt: '2026-12-14T19:05:00+05:30', minutes: 7, ratePerMinute: 32, amount: 230, status: 'completed', rating: 5 },
  { astrologer: 'dr-meera-iyer', mode: 'call', startedAt: '2026-12-09T18:20:00+05:30', minutes: 7, ratePerMinute: 25, amount: 175, status: 'completed', rating: 4 },
  { astrologer: 'tanvi-kapoor', mode: 'chat', startedAt: '2026-11-28T21:10:00+05:30', minutes: 5, ratePerMinute: 18, amount: 0, status: 'completed', note: 'First 5 minutes free' },
];

export const bookings = [
  { astrologer: 'pandit-suresh-joshi', type: 'video', slot: '2026-12-18T11:00:00+05:30', durationMinutes: 30, price: 1440, status: 'confirmed', note: 'Marriage compatibility' },
];

export const orders = [
  { number: 'OD-24118', items: [{ sku: 'p5', name: '5 Mukhi Rudraksha', qty: 1, price: 1299 }], subtotal: 1299, shipping: 0, total: 1299, status: 'shipped', placedAt: '2026-12-10', address: 'Pune, Maharashtra 411001' },
  { number: 'OD-23907', items: [{ sku: 'p6', name: 'Shree Yantra', qty: 1, price: 899 }], subtotal: 899, shipping: 49, total: 948, status: 'delivered', placedAt: '2026-11-22', address: 'Pune, Maharashtra 411001' },
];

export const reviews = [
  { astrologer: 'acharya-ravi-sharma', author: 'Neha', rating: 5, text: 'Clear and practical guidance about my job change.', date: '2026-12-11' },
  { astrologer: 'acharya-ravi-sharma', author: 'Arjun', rating: 5, text: 'Very patient, explained my chart step by step.', date: '2026-12-02' },
  { astrologer: 'dr-meera-iyer', author: 'Kavya', rating: 4, text: 'Helpful Vastu tips for the new flat.', date: '2026-11-30' },
];

export const referrals = [
  { code: 'PRIYA240', invitee: 'Rohan', status: 'joined', reward: 100, date: '2026-12-03' },
  { code: 'PRIYA240', invitee: 'Sana', status: 'invited', reward: 0, date: '2026-12-12' },
];
