import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { User } from "../models/User.js";

/**
 * Creates the two demo accounts shown on the login page, so the frontend
 * works the same as with the mock data. Safe to run many times: existing
 * accounts are left alone.
 *
 * Run with: npm run seed
 */
const DEMO_PASSWORD = "Password123";

const demoUsers = [
  { name: "Ayesha Khan", email: "student@demo.edu", role: "student" },
  { name: "Dr. Imran Ali", email: "examiner@demo.edu", role: "examiner" },
] as const;

async function seed() {
  await mongoose.connect(env.MONGO_URI);
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  for (const demo of demoUsers) {
    const result = await User.updateOne(
      { email: demo.email },
      { $setOnInsert: { ...demo, passwordHash } },
      { upsert: true },
    );
    console.log(`${demo.email}: ${result.upsertedCount ? "created" : "already exists"}`);
  }

  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error("Seeding failed:", error);
  await mongoose.disconnect();
  process.exit(1);
});
