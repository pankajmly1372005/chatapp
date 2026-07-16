import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    dp: {
      type: String,
    },
    email: { type: String, unique: true },
    passwordHash: String,
    realName: String,
    nickname: String,
    role: { type: String, enum: ["admin", "user"], default: "user" },
    isTrusted: { type: Boolean, default: false },
    publicKey: {
      type: String,
      default: null,
    },
  },
  { timestamps: true },
);

const User = mongoose.model("User", userSchema);
export default User;
