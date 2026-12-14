import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import fs from 'fs';
import { createApp } from '../app';
import { AuthService } from '../services/authService';

let mongod: MongoMemoryServer | null = null;

export async function setupTestDb() {
  const systemBinary = fs.existsSync('/opt/homebrew/bin/mongod') ? '/opt/homebrew/bin/mongod' : undefined;

  mongod = await MongoMemoryServer.create({
    binary: systemBinary ? { systemBinary } : undefined,
  });

  const uri = mongod.getUri();
  await mongoose.connect(uri);
  return createApp();
}

export async function teardownTestDb() {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
}

export async function clearTestDb() {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
}

export async function createTestOwner(email = 'test.owner@shopops.com', businessName = 'Test Boutique') {
  return AuthService.register({
    email,
    password: 'password123',
    name: 'Test Owner',
    businessName,
  });
}
