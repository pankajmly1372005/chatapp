import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: false,
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: false,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // message: {
    //   type: String,
    // },

    message: {
      // encryptedData: Buffer,
      // encryptedAESKey: Buffer,
      // iv: Buffer,
      iv: String,
      encryptedData: String,
    },

    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    media: [
      {
        fileName: String,
        originalName: String,
        fileType: String,
        fileSize: Number,
      },
    ],
  },
  { timestamps: true },
);
messageSchema.index({ groupId: 1 });
messageSchema.index({ conversationId: 1 });
messageSchema.index({ createdAt: -1 });
messageSchema.index({
  groupId: 1,
  senderId: 1,
  readBy: 1,
});
const Message = mongoose.model("Message", messageSchema);
export default Message;
