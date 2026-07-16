import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import {
  getGroupMessages,
  getMyGroups,
  getTrustedUser,
  getUnread,
  markRead,
} from "../controllers/chatController.js";
import { isTrusted } from "../middleware/roleMiddleware.js";
import { startPrivateConversation } from "../controllers/PchatController.js";

const router = express.Router();

router.get("/my-groups", authMiddleware, getMyGroups);
router.get("/group-messages/:groupId", authMiddleware, getGroupMessages);
router.post("/dm/:id", authMiddleware, startPrivateConversation);
router.get("/unread", authMiddleware, getUnread);
router.post("/read/:chatId", authMiddleware, markRead);
router.get("/trusted-users", authMiddleware, isTrusted, getTrustedUser);
export default router;
