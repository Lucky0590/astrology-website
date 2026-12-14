import mongoose from 'mongoose';

// Reuse one connection across serverless invocations.
let cached = globalThis.__mongoose || (globalThis.__mongoose = { conn: null, promise: null });

// Accept MONGODB_URI, or any env var holding a mongodb:// connection string
// (the Vercel MongoDB Atlas integration may add it under a prefixed name).
export function dbEnvName() {
  if (process.env.MONGODB_URI) return 'MONGODB_URI';
  return Object.keys(process.env).sort().find((k) => /^mongodb(\+srv)?:\/\//.test(process.env[k] || '')) || null;
}
export const hasDb = () => Boolean(dbEnvName());

export async function connect() {
  if (!hasDb()) return null;
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose.connect(process.env[dbEnvName()], {
      dbName: process.env.MONGODB_DB || 'astrology', serverSelectionTimeoutMS: 8000,
    }).catch((e) => { cached.promise = null; throw e; });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}
