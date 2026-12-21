// Tiny collection adapter: the same calls work on MongoDB (when a connection
// string is set) and on in-memory arrays (demo mode, resets on restart).
import crypto from 'node:crypto';
import { connect, hasDb } from '../db.js';
import * as M from './models.js';

const mem = {};
const plain = (d) => (d == null ? d : JSON.parse(JSON.stringify(d)));
const match = (doc, f) => Object.entries(f).every(([k, v]) => (v && typeof v === 'object' && '$in' in v ? v.$in.includes(doc[k]) : doc[k] === v));
const newId = () => crypto.randomBytes(12).toString('hex');

function memCol(name) {
  const rows = mem[name] || (mem[name] = []);
  return {
    async find(f = {}, { sort } = {}) {
      let r = rows.filter((d) => match(d, f)).map(plain);
      if (sort) { const [k, dir] = Object.entries(sort)[0]; r.sort((a, b) => (a[k] > b[k] ? dir : a[k] < b[k] ? -dir : 0)); }
      return r;
    },
    async findOne(f) { return plain(rows.find((d) => match(d, f)) || null); },
    async insert(doc) { const d = { _id: newId(), ...plain(doc) }; rows.push(d); return plain(d); },
    async insertMany(docs) { for (const d of docs) rows.push({ _id: newId(), ...plain(d) }); },
    async update(id, patch) { const d = rows.find((x) => x._id === id); if (!d) return null; Object.assign(d, plain(patch)); return plain(d); },
    async count(f = {}) { return rows.filter((d) => match(d, f)).length; },
  };
}

// A malformed id from a URL is treated as "not found", not a server error.
const safe = (fn, fallback) => fn().catch((e) => { if (e?.name === 'CastError') return fallback; throw e; });

function mongoCol(Model) {
  return {
    async find(f = {}, { sort } = {}) { await connect(); return safe(async () => plain(await Model.find(f).sort(sort || {}).lean()), []); },
    async findOne(f) { await connect(); return safe(async () => plain(await Model.findOne(f).lean()), null); },
    async insert(doc) { await connect(); return plain((await Model.create(doc)).toObject()); },
    async insertMany(docs) { await connect(); await Model.insertMany(docs); },
    async update(id, patch) { await connect(); return safe(async () => plain(await Model.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean()), null); },
    async count(f = {}) { await connect(); return Model.countDocuments(f); },
  };
}

export const col = (name) => (hasDb() ? mongoCol(M[name]) : memCol(name));
