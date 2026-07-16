import User from "../models/User.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import connectDB from "../config/db.js";

export const login = async (req, res) => {
  connectDB();
  const { email, password } = req.body;
  console.log(req.body);
  if (!email || !password) {
    return res.status(400).json({ error: "email and pass not found" });
  }

  const user = await User.findOne({ email });
  if (!user) return res.status(400).json({ error: "Invalid email" });

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) return res.status(400).json({ error: "Invalid credentials" });

  const token = jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "10d" },
  );

  console.log(token);
   
  
  
  res.cookie("token", token, {
    httpOnly: true,
    secure: false, // MUST be false on localhost (no HTTPS)
    sameSite: "lax", // VERY IMPORTANT
    path: "/",
  });

  res.status(200).json({
    message: "Login successful",
    token: token,
    name: user.realName,
    role: user.role,
    isTrusted: user.isTrusted,
  });
};

export const logout = (req, res) => {
  res.clearCookie("token");
  res.json({ message: "Logged out" });
};

export const verify = (req, res) => {
  return res.status(200).json({ success: true, user: req.user });
};
