// Runs the API against a throwaway in-memory MongoDB, pre-loaded with demo data.
// Handy for trying the project without Atlas. Data is LOST when the process stops —
// for the real demo use `npm run dev` with MONGO_URI pointing at MongoDB Atlas.
import './config/env.js';
import { MongoMemoryServer } from 'mongodb-memory-server';

const mongod = await MongoMemoryServer.create();
process.env.MONGO_URI = mongod.getUri('shopnest');
process.env.JWT_SECRET ||= 'dev-only-secret-not-for-production';
process.env.NODE_ENV ||= 'development';

const { connectDB } = await import('./config/db.js');
const { seedDatabase } = await import('./seed/seed.js');
const { default: app } = await import('./app.js');

await connectDB(process.env.MONGO_URI);
await seedDatabase();

const PORT = process.env.PORT || 5000;
const { startServer } = await import('./utils/startServer.js');
startServer(app, PORT, () => {
  console.log(`\n[in-memory DB] ShopNest API on http://localhost:${PORT}`);
  console.log('Demo logins: admin@shopnest.dev / Admin@123, customer@shopnest.dev / Customer@123\n');
});

const shutdown = async () => {
  await mongod.stop();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
