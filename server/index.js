import express from "express";
import http from "http";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRouter from "./src/routes/auth.js";
import adminRouter from "./src/routes/admin.js";
import chatRouter from "./src/routes/chat.js";
import { setupSocket } from "./src/sockets/socket.js";
import { Server } from "socket.io";
import authMiddleware from "./src/middleware/authMiddleware.js";
import upload from "./src/middleware/upload.js";
import fileRoutes from "./src/routes/file.js";
import connectDB from "./src/config/db.js";
import keyRouter from "./src/routes/key.js";
import { createClient } from "redis";
import { createAdapter } from "@socket.io/redis-adapter";

export const pubClient = createClient({
  url: process.env.REDIS_URL || "redis://localhost:6379",
});
const subClient = pubClient.duplicate();
await pubClient.connect();
await subClient.connect();

connectDB();
const app = express();
const server = http.createServer(app);
app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: [
      "http://localhost:3000",
      `${process.env.localIP}`,
      "http://192.168.36.104:3000",
    ],
    // origin:"*",
    credentials: true,
  }),
);

const io = new Server(server, {
  cors: {
    origin: [
      "http://localhost:3000",
      `${process.env.localIP}`,
      "http://192.168.36.104:3000",
    ],
    credentials: true,
  },
});

io.adapter(createAdapter(pubClient, subClient));

setupSocket(io, pubClient);

app.get("/", (req, res) => {
  res.send("API Running");
});

app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/chat", chatRouter);
app.use("/api/key", keyRouter);
app.use("/api/files", fileRoutes);
app.post(
  "/api/upload",
  authMiddleware,
  upload.array("files", 10),
  async (req, res) => {
    try {
      const files = req.files;

      const media = files.map((file) => ({
        fileName: file.filename,
        originalName: file.originalname,
        fileType: file.mimetype,
        fileSize: file.size,
      }));

      res.json(media);
    } catch (err) {
      console.log(err);
      res.status(500).json(err);
    }
  },
);

server.listen(process.env.PORT, () => {
  console.log(`Server running on port ${process.env.PORT}`);
});

// server.listen(process.env.PORT, "0.0.0.0", () => {
//   console.log(`Server running on port ${process.env.PORT}`);
// });
