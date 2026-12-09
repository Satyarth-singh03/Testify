import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";

async function seedDemoUsers() {
  const connected = await connectDB();
  if (!connected) {
    console.error("Cannot seed demo users without MONGODB_URI in server/.env");
    process.exit(1);
  }

  const demoAccounts = [
    {
      name: "Testify Admin",
      email: (process.env.ADMIN_EMAIL || "admin@testify.com").toLowerCase(),
      password: process.env.ADMIN_PASSWORD || "Admin@123",
      role: "admin",
    },
    {
      name: "Demo Student",
      email: "student@testify.com",
      password: "Student@123",
      role: "student",
    },
  ];

  for (const account of demoAccounts) {
    const existing = await User.findOne({ email: account.email });
    if (existing) {
      console.log(`Already exists: ${account.email} (${existing.role})`);
    } else {
      await User.create(account);
      console.log(`Created ${account.role}: ${account.email} / ${account.password}`);
    }
  }

  await mongoose.disconnect();
}

seedDemoUsers().catch((err) => {
  console.error("Demo seed failed:", err.message);
  process.exit(1);
});
