import User from "../models/User.js";

export const getKey = async (req, res) => {
  try {
    const { userId } = req.query;
    const user = await User.findOne({ _id: userId });
    if (!user) return res.status(404).json({ error: "user not found" });
    if (user.publicKey === null) return res.status(404).json({ error: "user's public key not found" });
    return res.status(200).json({ key: user.publickey });
  } catch (error) {
    return error;
  }
};

export const setKey = async (req, res) => {
  try {
    const { _id } = req.user;
    const { publicKey } = await req.body;
    if (!publicKey) return;
    const user = await User.findOne({ _id });
    if (!user) return res.status(404).json({ error: "user not found" });
    user.publicKey = JSON.stringify(publicKey);
    await user.save();
    return res.status(200).json({ message: "key stored" });
  } catch (error) {
    return error;
  }
};
