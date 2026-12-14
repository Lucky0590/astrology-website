import mongoose from 'mongoose';

// Reuse one connection across serverless invocations.
let cached = globalThis.__mongoose || (globalThis.__mongoose = { conn: null, promise: null });

export const hasDb = () => Boolean(process.env.MONGODB_URI);

export async function connect() {
  if (!hasDb()) return null;
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose.connect(process.env.MONGODB_URI, {
      dbName: process.env.MONGODB_DB || 'astrology', serverSelectionTimeoutMS: 8000,
    }).catch((e) => { cached.promise = null; throw e; });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}
