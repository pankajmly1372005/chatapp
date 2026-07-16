import dotenv from "dotenv";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import User from "../models/User.js";
import connectDB from "../config/db.js";

dotenv.config();

const run = async () => {
    await connectDB();
    const passwordHash = await bcrypt.hash("123", 10);

    await User.create([{
        email: "user1@company.com",
        passwordHash,
        realName: "user1",
        nickname: "user1 Nick",
        role: "user",
    }, {
        email: "client2@company.com",
        passwordHash,
        realName: "client2",
        nickname: "client2 Nick",
        role: "user",
    }, {
        email: "user2@company.com",
        passwordHash,
        realName: "user2",
        nickname: "user2 Nick",
        role: "user",
    }, {
        email: "client1@company.com",
        passwordHash,
        realName: "client1",
        nickname: "client1 Nick",
        role: "user",
    }]);


    console.log("users created");
    process.exit();
};

run();
