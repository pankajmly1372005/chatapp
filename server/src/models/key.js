import { model, Schema } from "mongoose";

const keySchema = Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    unique : true
  },
  publicKey: {
    type: String,
    required: true,
  },
});

const Key = model("Keys", keySchema);

export default Key;
