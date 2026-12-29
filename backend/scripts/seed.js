import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connect } from '../src/config/db.js';
import User from '../src/models/User.js';

const demoUsers = [
  { name: 'Demo Admin', email: 'admin@example.test', role: 'admin' },
  { name: 'Demo Engineer', email: 'engineer@example.test', role: 'engineer' },
  { name: 'Priya Nair', email: 'engineer2@example.test', role: 'engineer' },
  { name: 'Demo Employee', email: 'employee@example.test', role: 'employee' },
];

async function seedUsers() {
  if (!process.env.DEMO_PASSWORD) {
    throw new Error('Set DEMO_PASSWORD in backend/.env before seeding demo accounts.');
  }
  if (process.env.DEMO_PASSWORD.trim().length < 8) {
    throw new Error('DEMO_PASSWORD must be at least 8 characters long.');
  }

  try {
    await connect();
    const passwordHash = await bcrypt.hash(process.env.DEMO_PASSWORD, 12);

    let createdCount = 0;
    for (const account of demoUsers) {
      const result = await User.updateOne(
        { email: account.email },
        {
          $setOnInsert: {
            name: account.name,
            email: account.email,
            role: account.role,
            passwordHash,
          },
        },
        { upsert: true }
      );
      if (result.upsertedCount > 0) {
        createdCount++;
        console.log(`Created demo account: ${account.email} (${account.role})`);
      } else {
        console.log(`Already exists: ${account.email} (${account.role})`);
      }
    }

    console.log(`Demo accounts ready (${createdCount} created).`);
  } catch (error) {
    console.error('User seeding failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedUsers();
