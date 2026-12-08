import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";

async function seedAdmin() {
  const connected = await connectDB();
  if (!connected) {
    console.error("Cannot seed admin without MONGODB_URI in server/.env");
    process.exit(1);
  }

  const email = (process.env.ADMIN_EMAIL || "admin@testify.com").toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "Admin@123";
  const name = process.env.ADMIN_NAME || "Testify Admin";

  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== "admin") {
      existing.role = "admin";
      await existing.save();
      console.log(`Updated ${email} to admin role.`);
    } else {
      console.log(`Admin user already exists: ${email}`);
    }
  } else {
    await User.create({
      name,
      email,
      password,
      role: "admin",
    });
    console.log(`Created admin user: ${email} (password: ${password})`);
  }

  await mongoose.disconnect();
}

seedAdmin().catch((err) => {
  console.error("Admin seed failed:", err.message);
  process.exit(1);
});
