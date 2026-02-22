// routes/chatRoutes.js
import express from "express";
import {
  createOrGetRoom,
  sendMessage,
  getMyChats,
  getMessages,
} from "../Controller/chatController.js";

import { isAuthenticated } from "../middleware/isAuthenticated.js";
import upload from "../middleware/upload.js";

const chatRouter = express.Router();

chatRouter.post("/room", isAuthenticated, createOrGetRoom);

chatRouter.post("/send", isAuthenticated,upload.single("image"), sendMessage);
chatRouter.get("/my-chats", isAuthenticated, getMyChats);

chatRouter.get("/messages/:roomId", isAuthenticated, getMessages);

export default chatRouter;
