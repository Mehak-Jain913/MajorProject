import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';
import { connectDB } from './config/db.js';
import { ensureSeeded } from './seed/seedDatabase.js';

const PORT = parseInt(process.env.PORT || '5000', 10);

const startServer = async () => {
  try {
    await connectDB();
    await ensureSeeded();

    const server = app.listen(PORT, () => {
      console.log(`BuildOps API server listening on http://localhost:${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`Received ${signal}. Closing server and MongoDB connection...`);
      server.close(async () => {
        await mongoose.connection.close();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('Failed to start BuildOps backend:', err);
    process.exit(1);
  }
};

startServer();
