import connectDB from "../config/db.js";
import User from "../models/User.js";
import jwt from "jsonwebtoken";

const authMiddleware = async (req, res, next) => {
  // connectDB();
  const token = req.cookies.token;
  if (!token)
    return res.status(401).json({ message: "Unauthorized middleware" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select(
      "-passwordHash -email ",
    );
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
};

export default authMiddleware;
