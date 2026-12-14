import mongoose from 'mongoose';
const { Schema, model, models } = mongoose;
const opts = { timestamps: true };

const make = (name, schema) => models[name] || model(name, schema);

export const User = make('User', new Schema({
  phone: { type: String, required: true, unique: true }, name: String, email: String,
  role: { type: String, enum: ['seeker', 'astrologer', 'admin', 'affiliate'], default: 'seeker' },
  birth: { date: String, time: String, place: String },
  walletBalance: { type: Number, default: 0, min: 0 }, referralCode: { type: String, unique: true, sparse: true },
  referredBy: String, photo: String,
}, opts));

export const Astrologer = make('Astrologer', new Schema({
  slug: { type: String, required: true, unique: true }, initials: String, name: { type: String, required: true }, photo: String,
  skills: [String], languages: [String], experienceYears: Number, bio: String,
  rating: { type: Number, default: 0 }, reviewCount: { type: Number, default: 0 },
  pricePerMinute: { type: Number, required: true }, status: { type: String, enum: ['online', 'busy', 'offline'], default: 'offline' },
  kycVerified: { type: Boolean, default: false },
}, opts).index({ status: 1, rating: -1 }));

export const Consultation = make('Consultation', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true }, astrologer: { type: Schema.Types.ObjectId, ref: 'Astrologer', required: true },
  mode: { type: String, enum: ['chat', 'call', 'video'], required: true }, startedAt: Date, endedAt: Date,
  minutes: Number, ratePerMinute: Number, amount: Number, rating: Number, note: String,
  status: { type: String, enum: ['requested', 'active', 'completed', 'cancelled'], default: 'requested' },
}, opts));

export const Booking = make('Booking', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true }, astrologer: { type: Schema.Types.ObjectId, ref: 'Astrologer', required: true },
  type: { type: String, enum: ['chat', 'call', 'video', 'puja'], required: true }, slot: { type: Date, required: true },
  durationMinutes: Number, price: Number, note: String,
  status: { type: String, enum: ['pending', 'confirmed', 'completed', 'cancelled'], default: 'pending' },
}, opts));

export const WalletTransaction = make('WalletTransaction', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }, date: Date, description: String,
  amount: { type: Number, required: true }, status: { type: String, enum: ['pending', 'success', 'failed'], default: 'pending' },
  method: String, reference: String,
}, opts));

export const Product = make('Product', new Schema({
  sku: { type: String, unique: true }, slug: { type: String, required: true, unique: true }, name: String, subtitle: String,
  category: String, price: Number, mrp: Number, rating: Number, reviewCount: Number, art: String, tag: String, stock: { type: Number, default: 0 },
}, opts));

export const Order = make('Order', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true }, number: { type: String, unique: true },
  items: [{ sku: String, name: String, qty: Number, price: Number }], subtotal: Number, shipping: Number, total: Number,
  status: { type: String, enum: ['placed', 'packed', 'shipped', 'delivered', 'cancelled', 'returned'], default: 'placed' },
  placedAt: Date, address: String,
}, opts));

export const Review = make('Review', new Schema({
  astrologer: { type: Schema.Types.ObjectId, ref: 'Astrologer', required: true, index: true }, user: { type: Schema.Types.ObjectId, ref: 'User' },
  author: String, rating: { type: Number, min: 1, max: 5 }, text: String, date: Date,
}, opts));

export const Referral = make('Referral', new Schema({
  referrer: { type: Schema.Types.ObjectId, ref: 'User', required: true }, code: String, invitee: String,
  status: { type: String, enum: ['invited', 'joined', 'rewarded'], default: 'invited' }, reward: { type: Number, default: 0 }, date: Date,
}, opts));
