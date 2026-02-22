import mongoose from "mongoose";

const chatRoomSchema = new mongoose.Schema(
  {
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],

    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
    },

    pairKey: {
      type: String,
      unique: true, // ✅ Only one room per pair
      required: true,
    },

    lastMessage: {
      type: String,
      default: "",
    },

    lastSender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

export const ChatRoom = mongoose.model("ChatRoom", chatRoomSchema);
