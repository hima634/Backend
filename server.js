import express from "express";
import "dotenv/config";
import http from "http";
import { Server } from "socket.io";

import userRoute from "./Router/userRoute.js";
import connectDB from "./database/db.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import ItemRoute from "./Router/ItemRoute.js";
import chatRouter from "./Router/chatRoute.js";
import { chatSocket } from "./socket/chatSocket.js"; // 👈 import socket

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());



app.use(
  cors({
   origin:true,
    credentials: true,
  })
);

app.use((req, res, next) => {
  console.log(req.url, req.method);
  next();
});

app.use("/api/user", userRoute);
app.use("/api/item", ItemRoute);
app.use("/api/chat", chatRouter);

// ✅ CREATE HTTP SERVER
const server = http.createServer(app);

// ✅ ATTACH SOCKET.IO
const io = new Server(server, {
  cors: {
    origin: true,
    credentials: true,
  },
});
app.set("io", io);

chatSocket(io);

connectDB();

const port = process.env.PORT || 3000;
server.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
