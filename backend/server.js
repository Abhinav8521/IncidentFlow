import 'dotenv/config';
import mongoose from 'mongoose';
import app from './src/app.js';
import { connect } from './src/config/db.js';

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
  console.error('Missing required environment variables: MONGO_URI and JWT_SECRET');
  process.exit(1);
}

if (process.env.JWT_SECRET.length < 32) {
  console.warn('Warning: JWT_SECRET should be at least 32 characters for strong security.');
}

const port = Number(process.env.PORT) || 5000;

await connect();
const server = app.listen(port, () => {
  console.log(`IncidentFlow API running on http://localhost:${port}`);
});

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down gracefully...`);
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
