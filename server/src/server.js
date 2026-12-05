import dns from "node:dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);
import './config/env.js';
import app from './app.js';
import { connectDB } from './config/db.js';
import { startServer } from './utils/startServer.js';

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is not set. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

connectDB(process.env.MONGO_URI)
  .then(() => {
    startServer(app, PORT, () => console.log(`ShopNest API listening on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  });
