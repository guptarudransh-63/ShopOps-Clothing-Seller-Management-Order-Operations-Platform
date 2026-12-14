import mongoose from 'mongoose';
import { config } from './env';

export async function connectDatabase(uri?: string): Promise<typeof mongoose> {
  const mongoUri = uri || config.mongoUri;
  try {
    const conn = await mongoose.connect(mongoUri, {
      autoIndex: true,
    });
    console.log(`[Database] MongoDB connected successfully to ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error('[Database] MongoDB connection error:', error);
    throw error;
  }
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
