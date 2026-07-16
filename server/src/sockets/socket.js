import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Group from "../models/Group.js";
import Message from "../models/Message.js";
import Conversation from "../models/Conversation.js";

let ioInstance;
export const setupSocket = (io, redisClient) => {
  // Middleware for socket auth

  ioInstance = io;

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;

      if (!token) return next(new Error("Not authorized"));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
     
      const user = await User.findById(decoded.id);
      if (!user) return next(new Error("User not found"));

      socket.user = user;
      next();
    } catch (error) {
      next(new Error("Authentication failed"));
    }
  });

  io.on("connection", async (socket) => {
    await redisClient.hSet(
      "onlineUsers",
      socket.user._id.toString(),
      socket.id,
    );
    const onlineUserIds = await redisClient.hKeys("onlineUsers");
    io.emit("updateOnlineUsers", onlineUserIds);

    const groups = await Group.find({ users: socket.user._id });

    groups.forEach((group) => {
      socket.join(`group-${group._id}`);
    });

    socket.on("joinChat", (chatId) => {
      socket.join(chatId);
    });

    const conversations = await Conversation.find({
      participants: socket.user._id,
    });

    conversations.forEach((conversation) => {
      socket.join(conversation._id.toString());
    });

    socket.on("sendGroupMessage", async ({ groupId, message, media }) => {
      try {
        if (!message?.trim() && !media) return;
        const sender = socket.user;

        const newMessage = new Message({
          groupId,
          senderId: socket.user._id,
          message: message || "",
          media: media || null,
          readBy: [socket.user._id],
        });

        await newMessage.save();
        console.log(newMessage.message);
        // Get group with users
        // const group = await Group.findById(groupId).populate("users");
        let group = await redisClient.get(`group:${groupId}`);

        if (group) {
          group = JSON.parse(group);
        } else {
          group = await Group.findById(groupId).populate("users");
          await redisClient.set(
            `group:${groupId}`,
            JSON.stringify(group),
            { EX: 600 }, // cache 10 min
          );
        }
        //
        for (const member of group.users) {
          const receiverSocketId = await redisClient.hGet(
            "onlineUsers",
            member._id.toString(),
          );

          if (!receiverSocketId) continue; // user offline

          let displayName;
          let realname;
          // Always expose sender real name to sender
          if (receiverSocketId === socket.id) {
            displayName = sender.realName;
          } else {
            // RULE LOGIC
            if (member.role === "admin") {
              realname = (sender.realName, (displayName = sender.realName));
              displayName = sender.nickname;
            } else {
              if (!sender.isTrusted) {
                // If sender is NOT trusted -> always nickname
                displayName = sender.nickname;
              } else {
                // sender IS trusted
                if (member.isTrusted) {
                  displayName = sender.realName;
                } else {
                  displayName = sender.nickname;
                }
              }
            }
          }

          io.to(receiverSocketId).emit("newGroupMessage", {
            groupId,
            grpname: group.name,
            _id: newMessage._id,
            message: newMessage.message,
            senderNickname: displayName,
            senderRealname: realname,
            createdAt: newMessage.createdAt,
            media: newMessage.media,
          });
        }
      } catch (error) {
        console.error(error);
      }
    });

    // p Chat

    socket.on("joinPrivate", async (conversationId) => {
      try {
        const conversation = await Conversation.findById(conversationId);

        if (!conversation) return;
        console.log("JOINING ROOM:", conversationId);
        const isParticipant = conversation.participants.some(
          (p) => p.toString() === socket.user._id.toString(),
        );

        if (!isParticipant) return;

        socket.join(conversationId);
      } catch (err) {
        console.error(err);
      }
    });

    socket.on(
      "sendPrivateMessage",
      async ({ conversationId, message, media }) => {
        if (!message && !media) return;
        const sender = socket.user;

        if (!sender || !sender.isTrusted) return;

        const conversation = await Conversation.findById(conversationId);

        if (!conversation) return;

        const isParticipant = conversation.participants.some(
          (p) => p.toString() === socket.user._id.toString(),
        );

        if (!isParticipant) return;

        const newMessage = new Message({
          groupId: conversationId,
          senderId: socket.user._id,
          message: message || "",
          readBy: [socket.user._id],
          media: media || null,
        });
        await newMessage.save();

        io.to(conversationId).emit("newPrivateMessage", {
          conversationId,
          _id: newMessage._id.toString(),
          message,
          senderId: socket.user._id.toString(),
          originalName: newMessage.originalName,
          fileType: newMessage.fileType,
          fileName: newMessage.fileName,
          senderNickname: sender.realName,
          nickname: sender.nickname,
          createdAt: newMessage.createdAt,
          media: newMessage.media,
        });
      },
    );
    // mark messages as read
    socket.on("markAsRead", async ({ chatId }) => {
      const userId = socket.user._id;
      await Message.updateMany(
        {
          groupId: chatId,
          senderId: { $ne: userId },
          readBy: { $ne: userId },
        },
        { $addToSet: { readBy: userId } },
      );
    });

    socket.on("typing", ({ chatId }) => {
      socket.to(chatId).emit("typing", {
        userId: socket.user._id,
        realName: socket.user.realName,
      });
    });

    socket.on("disconnect", async () => {
      await redisClient.hDel("onlineUsers", socket.user._id.toString());
      const onlineUserIds = await redisClient.hKeys("onlineUsers");
      io.emit("updateOnlineUsers", onlineUserIds);
      console.log("User disconnected:", socket.user.email);
    });
  });
};

export const getIO = () => {
  if (!ioInstance) {
    throw new Error("Socket.io not initialized");
  }
  return ioInstance;
};
