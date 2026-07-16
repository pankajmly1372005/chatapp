import dotenv from "dotenv";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import User from "../models/User.js";
import connectDB  from "../config/db.js";

dotenv.config();

const run = async () => {
  await connectDB();
  const passwordHash = await bcrypt.hash("admin123", 10);

  await User.create({
    email: "admin@company.com",
    passwordHash,
    realName: "Super Admin",
    nickname: "Admin",
    role: "admin",
    isTrusted: true,
  });

  console.log("Admin created");
  process.exit();
};

run();
