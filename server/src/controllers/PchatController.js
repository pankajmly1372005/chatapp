import { pubClient } from "../../index.js";
import Conversation from "../models/Conversation.js";
import User from "../models/User.js";
import { getIO } from "../sockets/socket.js";
export const startPrivateConversation = async (req, res) => {
  const io = getIO();
  try {
    const currentUserId = req.user.id;
    const { id } = await req.params;
    const currentUser = await User.findById(currentUserId);
    const targetUser = await User.findById(id);

    if (!currentUser || !targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!currentUser.isTrusted || !targetUser.isTrusted) {
      return res.status(403).json({
        message: "Private chat allowed only between trusted users",
      });
    }

    let conversation = await Conversation.findOne({
      participants: { $all: [currentUserId, id] },
    });

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [currentUserId, id],
      });
    }

    conversation = await conversation.populate(
      "participants",
      "realName nickname publicKey",
    );

    function getSocketIds(userIds) {
      // return userIds.map((id) => onlineUsers.get(id) || null);
      return userIds.map((id) => pubClient.hGet("onlineUsers", id) || null);
    }

    const receives = getSocketIds(
      conversation.participants.map((p) => p._id.toString()),
    );
    console.log(
      receives,
      "receivesreceivesreceivesreceivesreceivesreceivesreceives",
    );

    receives.forEach((socketId) => {
      if (socketId) {
        io.to(socketId).emit("newConversation", conversation);
        const socketInstance = io.sockets.sockets.get(socketId);

        if (socketInstance) {
          socketInstance.join(conversation._id.toString());
        }
      }
    });

    conversation.participants = conversation.participants.filter(
      (par) => !par._id.equals(currentUser._id),
    );

    return res.json(conversation);
  } catch (err) {
    console.log(err);
    return res.status(500).json({ message: "Server error" });
  }
};
