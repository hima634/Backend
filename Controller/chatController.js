// controllers/chatController.js
import cloudinary from "../config/cloudinary.js";
import {ChatRoom} from "../model/chatRoomModel.js";
import {Message} from "../model/messageModel.js"
import streamifier from "streamifier";

export const createOrGetRoom = async (req, res) => {
  try {
    const userId = req.user._id.toString();
    const { sellerId,itemId } = req.body;
   
    // Sort IDs to make same key always
    const pair = [userId, sellerId].sort();
    
    const pairKey = pair.join("_");

    // Check existing room
    let room = await ChatRoom.findOne({ pairKey });

    if (room) {
      return res.json({ success: true, room });
    }

    // Create new room
    room = await ChatRoom.create({
      members: pair,
      pairKey,
      itemId
    });

    return res.json({ success: true, room });
  } catch (err) {
    console.error("CREATE ROOM ERROR:", err);
    res.status(500).json({ success: false });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const userId = req.user._id;
    const { roomId, text } = req.body;

    let imageUrl = null;
    // 🔥 If image exists → upload to Cloudinary
    console.log(req.file);
    if (req.file) {
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: "chat-images" }, 
          (error, result) => {
            if (result) resolve(result);
            else reject(error);
          }
        );

        streamifier.createReadStream(req.file.buffer)
          .pipe(stream);
      });

      imageUrl = result.secure_url;
    }
   

    const message = await Message.create({
      roomId,
      sender: userId,
      text,
      image:imageUrl,
      seenBy: [userId],
    });
    //  populate sender before sending response
    const populatedMessage = await message.populate(
      "sender",
      "firstName lastName profilePic"
    );

    await ChatRoom.findByIdAndUpdate(roomId, {
      lastMessage: text || "📷 Image",
      lastSender: userId,
    });

    res.status(200).json({
      success: true,
      message: populatedMessage,
    });
  } catch (err) {
    console.error("SEND MESSAGE ERROR:", err);
    res.status(500).json({ success: false });
  }
};


export const getMyChats = async (req, res) => {
  try {
    const userId = req.user._id;

    const rooms = await ChatRoom.find({
      members: userId,
    })
      .populate("members", "firstName lastName profilePic")
      .populate("itemId", "title images")
      .sort({ updatedAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      rooms,
    });
  } catch (err) {
    console.error("GET CHATS ERROR:", err);
    res.status(500).json({ success: false });
  }
};


export const getMessages = async (req, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user._id;

    // mark unseen messages as seen
    await Message.updateMany(
      { roomId, seenBy: { $ne: userId } },
      { $push: { seenBy: userId } }
    );
    req.app.get("io").to(roomId).emit("messages-seen", {
      roomId,
      userId,
    });

    const messages = await Message.find({ roomId })
      .populate("sender", "firstName profilePic")
      .sort({ createdAt: 1 });

    res.json({ success: true, messages });
  } catch (err) {
    res.status(500).json({ success: false });
  }
};
