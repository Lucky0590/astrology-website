import 'dotenv/config';
import { connect, hasDb } from './db.js';
import { seedDatabase } from './seedData.js';
import mongoose from 'mongoose';

if (!hasDb()) { console.error('Set MONGODB_URI in .env first.'); process.exit(1); }
await connect();
const counts = await seedDatabase({ reset: process.argv.includes('--reset') });
console.log('Seeded:', counts);
await mongoose.disconnect();
