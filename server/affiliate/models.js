// Mongoose models for the affiliate module (AFF-01..07). References to other
// collections are stored as strings so the same service code runs on MongoDB
// and on the in-memory fallback.
import mongoose from 'mongoose';
const { Schema, model, models } = mongoose;
const opts = { timestamps: true };
const make = (name, schema) => models[name] || model(name, schema);

export const Affiliate = make('Affiliate', new Schema({
  name: { type: String, required: true }, email: { type: String, required: true, unique: true, lowercase: true },
  phone: String, passwordHash: String, type: { type: String, enum: ['influencer', 'astrologer', 'user', 'business', 'other'], default: 'influencer' },
  channel: String, audience: String, code: { type: String, unique: true },
  status: { type: String, enum: ['pending', 'active', 'suspended', 'rejected'], default: 'active' },
  kycStatus: { type: String, enum: ['not_submitted', 'submitted', 'verified', 'rejected'], default: 'not_submitted' },
  pan: String, bank: { holder: String, account: String, ifsc: String, bankName: String },
  userId: String, astrologerSlug: String, note: String, joinedAt: Date, passwordChangedAt: Date,
}, opts));

export const AffiliateLink = make('AffiliateLink', new Schema({
  affiliateId: { type: String, index: true }, slug: { type: String, unique: true }, name: String, target: String,
  archived: { type: Boolean, default: false }, createdAt: Date,
}));

export const AffiliateClick = make('AffiliateClick', new Schema({
  affiliateId: { type: String, index: true }, linkId: String, at: Date,
}));

export const AffiliateReferral = make('AffiliateReferral', new Schema({
  affiliateId: { type: String, index: true }, linkId: String, userId: { type: String, unique: true }, name: String,
  joinedAt: Date, status: { type: String, enum: ['registered', 'converted'], default: 'registered' },
  firstPaidAt: Date, spend: { type: Number, default: 0 }, expiresAt: Date,
}));

export const Commission = make('Commission', new Schema({
  affiliateId: { type: String, index: true }, referralId: String, linkId: String, kind: { type: String, enum: ['first_recharge', 'recharge', 'order', 'adjustment'] },
  sourceRef: String, base: Number, rate: Number, amount: Number,
  status: { type: String, enum: ['pending', 'available', 'reversed'], default: 'pending' },
  at: Date, availableAt: Date, note: String,
}));

export const Withdrawal = make('Withdrawal', new Schema({
  affiliateId: { type: String, index: true }, amount: Number, tds: Number, net: Number, account: String,
  status: { type: String, enum: ['requested', 'approved', 'paid', 'rejected'], default: 'requested' },
  reason: String, reference: String, provider: String, requestedAt: Date, decidedAt: Date,
}));

export const AffiliateTicket = make('AffiliateTicket', new Schema({
  affiliateId: { type: String, index: true }, number: String, topic: String, subject: String, message: String,
  status: { type: String, enum: ['open', 'answered', 'closed'], default: 'open' }, replies: [{ from: String, text: String, at: Date }], at: Date,
}));

export const AffiliateSettings = make('AffiliateSettings', new Schema({ key: { type: String, unique: true }, value: Schema.Types.Mixed }));

export const AffiliateOutbox = make('AffiliateOutbox', new Schema({
  to: String, template: String, subject: String, body: String, mode: String, at: { type: Date, index: true },
}));
