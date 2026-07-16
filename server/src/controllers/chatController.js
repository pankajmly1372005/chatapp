import Conversation from "../models/Conversation.js";
import Group from "../models/Group.js";
import Message from "../models/Message.js";
import User from "../models/User.js";

export const markRead = async (req, res) => {
  const userId = req.user._id;
  const chatId = req.params.chatId;

  await Message.updateMany(
    {
      groupId: chatId,
      senderId: { $ne: userId },
      readBy: { $ne: userId },
    },
    { $addToSet: { readBy: userId } },
  );

  res.json({ success: true });
};

// export const getUnread = async (req, res) => {
//   try {
//     const userId = req.user._id;

//     const messages = await Message.aggregate([
//       {
//         $match: {
//           readBy: { $ne: userId },
//         },
//       },
//       {
//         $group: {
//           _id: "$groupId",
//           count: { $sum: 1 },
//         },
//       },
//     ]);

//     res.json(messages);
//   } catch (error) {
//     console.log(error);
//     res.status(500).json({ message: "Server error" });
//   }
// };

export const getUnread = async (req, res) => {
  try {
    const userId = req.user._id;

    const groups = await Group.find({ users: userId }, { _id: 1 });
    const conversations = await Conversation.find(
      { participants: userId },
      { _id: 1 },
    );

    const conversationIds = conversations.map((c) => c._id);
    const groupIds = groups.map((g) => g._id);
    const ids = [...groupIds, ...conversationIds];
    const messages = await Message.aggregate([
      {
        $match: {
          groupId: { $in: ids },
          senderId: { $ne: userId },
          readBy: { $ne: userId },
        },
      },
      {
        $group: {
          _id: "$groupId",
          count: { $sum: 1 },
        },
      },
    ]);

    res.json(messages);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
};

export const getGroupMessages = async (req, res) => {
  try {
    const { groupId } = req.params;
    const user = await req.user;
    const { before, after } = req.query;
    let query = { groupId };
    if (before) {
      query.createdAt = { $lt: new Date(before) };
    }
    if (after) {
      query.createdAt = { $gt: new Date(after) };
      console.log("AFTER", after);
    }

    const isValid =
      (await Group.findOne({ _id: groupId, users: req.user._id })) ||
      (await Conversation.findOne({
        _id: groupId,
        participants: req.user._id,
      }));

    if (!isValid && user.role !== "admin") {
      return res.status(404).json({ error: "grp ID  is Invalid" });
    }

    if (user.role === "admin") {
      // const messages = await Message.find({ groupId })
      let messages;
      if (after) {
        messages = await Message.find(query)
          .sort({ createdAt: -1 })
          .populate("senderId", "realName nickname");
      } else {
        messages = await Message.find(query)
          .sort({ createdAt: -1 })
          .populate("senderId", "realName nickname")
          .limit(15);
      }
      const result = messages.map((msg) => ({
        _id: msg._id,
        message: msg.message,
        senderRealname: msg.senderId.realName,
        senderNickname: msg.senderId.nickname,
        createdAt: msg.createdAt,
        //
        media: msg.media,
      }));
      res.json(result.reverse());
    } else {
      let messagess;
      if (after) {
        messagess = await Message.find(query)
          .sort({ createdAt: -1 })
          .populate("senderId", "realName nickname isTrusted")
          .lean()
          .limit(15);
      } else {
        messagess = await Message.find(query)
          .sort({ createdAt: -1 })
          .populate("senderId", "realName nickname isTrusted")
          .lean();
      }

      const formattedMessages = messagess.map((msg) => {
        const isSelf = msg.senderId._id.toString() === user._id.toString();
        const canSeeRealName =
          isSelf || (user.isTrusted && msg.senderId.isTrusted);

        return {
          ...msg,
          senderRealname: canSeeRealName ? msg.senderId.realName : undefined,
          senderName: canSeeRealName
            ? msg.senderId.realName
            : msg.senderId.nickname,
        };
      });
      const result = formattedMessages.map((msg) => ({
        _id: msg._id,
        message: msg.message,
        senderNickname: msg.senderName,
        createdAt: msg.createdAt,
        media: msg.media,
      }));
      res.json(result.reverse());
    }
  } catch (error) {
    res.status(500).json({ message: "Server errorRRRRR" });
  }
};

export const getMyGroups = async (req, res) => {
  try {
    const userId = req.user._id;

    const groups = await Group.find({
      users: userId,
    }).select("name createdAt");

    const dm = await Conversation.find({ participants: userId }).populate(
      "participants",
      // "realName nickname _id",
      `realName ${req.user.role === "admin" && "nickname"} _id publicKey`,
    );

    const dmm = dm.map((conversation) => {
      const otherUsers = conversation.participants.filter(
        (par) => !par._id.equals(userId),
      );

      return {
        ...conversation.toObject(),
        participants: otherUsers,
      };
    });

    // console.log(dmm);
    res.json([...groups, ...dmm]);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

export const getTrustedUser = async (req, res) => {
  try {
    const trustedUser = await User.find({
      isTrusted: true,
      _id: { $ne: req.user._id },
    }).select(
      "-email -passwordHash -createdAt -updatedAt -nickname -__v -isTrusted -role",
    );

    return res.status(200).json(trustedUser);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};
