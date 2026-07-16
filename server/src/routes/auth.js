import express from "express";
import { login, logout, verify } from "../controllers/authController.js";
import authMiddleware from "../middleware/authMiddleware.js";
const router = express();

router.post("/login", login);
router.post("/logout", logout);
router.get("/verify", authMiddleware, verify);

export default router;
