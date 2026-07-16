import bcrypt from "bcrypt";
import User from "../models/User.js";
import Group from "../models/Group.js";
import { getIO } from "../sockets/socket.js";
import { pubClient } from "../../index.js";
export const createUser = async (req, res) => {
  try {
    const { email, password, realName, nickname, role } = req.body;
    const existing = await User.findOne({ email });
    if (existing)
      return res.status(400).json({ message: "User already exists" });

    const domain = email.split("@")[1];
    const isTrusted = domain === process.env.TRUSTED_DOMAIN;

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      email,
      passwordHash,
      realName,
      nickname,
      role: role || "user",
      isTrusted,
    });

    res.status(201).json({
      message: "User created",
      user: {
        id: user._id,
        email: user.email,
        nickname: user.nickname,
        isTrusted: user.isTrusted,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json(error);
  }
};
export const createGroup = async (req, res) => {
  try {
    const { name, users } = req.body;
    if (!name || !users) {
      return res.status(404).json({ error: " name or users is not provided" });
    }
    const group = await Group.create({
      name,
      users: [req.user._id, ...users],
      createdBy: req.user._id,
    });

    res.status(201).json({
      message: "Group created",
      group,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

export const addUserToGroup = async (req, res) => {
  try {
    const io = getIO();
    const { users } = req.body;
    const { id } = req.params;
    const group = await Group.findById(id);

    const added = users.filter(
      (id) => !group.users.some((gUser) => gUser._id.toString() === id),
    );

    const removed = group.users.filter(
      (gUser) => !users.some((user) => user === gUser._id.toString()),
    );

  
    added.forEach((user) => {
      // const socketId = onlineUsers.get(user);
      const socketId = pubClient.hGet("onlineUsers", user);
      if (socketId) {
        io.to(socketId).emit("addedToGroup", group);
      }
    });
    removed.forEach((user) => {
      // const socketId = onlineUsers.get(user.toString());
      const socketId = pubClient.hGet("onlineUsers", user.toString());
      if (socketId) {
        io.to(socketId).emit("removedFromGroup", group);
      }
    });

    if (!group) return res.status(404).json({ message: "Group not found" });
    group.users = [];
    users.forEach((u) => {
      if (!group.users.includes(u)) {
        group.users.push(u);
      }
    });

    if (!group.users.includes(req.user._id)) {
      group.users.push(req.user._id);
    }
    await group.save();

    res.status(200).json({
      success: true,
      message: "User added to group",
      group,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
};

export const getGroup = async (req, res) => {
  try {
    const { id } = req.params;

    const group = await Group.findById(id).populate(
      "users",
      "email nickname realName isTrusted",
    );

    if (!group) return res.status(404).json({ message: "Group not found" });

    res.json(group);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

export const getAllGroup = async (req, res) => {
  try {
    const group = await Group.find();

    if (!group) return res.status(404).json({ message: "Group not found" });

    res.json(group);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

export const getUsers = async (req, res) => {
  try {
    const users = await User.find();
    return res.status(200).json(users);
  } catch (error) {
    return res.status(500).json(error);
  }
};

export const getUser = async (req, res) => {
  try {
    const { id } = await req.params;
    const users = await User.findById(id);
    return res.status(200).json(users);
  } catch (error) {
    return res.status(500).json(error);
  }
};

export const getgroupMember = async (req, res) => {
  try {
    const { id } = await req.params;
    const mem = await Group.findById(id).populate("users");
    const allusers = await User.find().select("-passwordHash");
    return res.status(200).json({ mem, allusers });
  } catch (err) {
    return res.status(500).json(err);
  }
};
