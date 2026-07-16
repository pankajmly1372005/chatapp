import express from "express";
import { getKey, setKey } from "../controllers/key.js";
import authMiddleware from "../middleware/authMiddleware.js";
const router = express.Router();
router.use(authMiddleware);
router.get("/", getKey);
router.post("/", setKey);

export default router;
