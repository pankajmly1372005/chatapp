import express from "express";
import path from "path";
import fs from "fs";
import Message from "../models/Message.js";
import Group from "../models/Group.js";
import Conversation from "../models/Conversation.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.get(
  "/download/:messageId/:fileIndex",
  authMiddleware,
  async (req, res) => {
    try {
      const { messageId, fileIndex } = req.params;

      const message = await Message.findById(messageId);
      const file = message.media[fileIndex];

      if (!messageId || !fileIndex) {
        return res.status(404).json({ message: "File not found" });
      }

      let isAllowed = false;

      // ✅ If group message
      const group = await Group.findById(message.groupId);
      if (group) {
        isAllowed = group.users.some(
          (userId) => userId.toString() === req.user._id.toString(),
        );
      }

      // ✅ If private conversation
      const conversation = await Conversation.findById(message.groupId);
      if (conversation) {
        isAllowed = conversation.participants.some(
          (userId) => userId.toString() === req.user._id.toString(),
        );
      }

      if (!isAllowed && req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized" });
      }

      const filePath = path.join("uploads", file.fileName);

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ message: "File missing on server" });
      }

      // ✅ Force download instead of open
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${file.originalName || file.fileName}"`,
      );
      res.setHeader("Content-Type", file.fileType);

      res.sendFile(path.resolve(filePath));
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error" });
    }
  },
);

export default router;
