import { Message } from "../model/messageModel.js";

// socket/chatSocket.js
export const chatSocket = (io) => {
  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("join-room", (roomId) => {
      socket.join(roomId);
    });

    socket.on("send-message", (data) => {
      socket.to(data.roomId).emit("receive-message", data);
    });

    socket.on("mark-seen", async ({ roomId, messageId }) => {
      const userId = socket.userId; // or however you store user
    
      await Message.findByIdAndUpdate(messageId, {
        $addToSet: { seenBy: userId },
      });
    
      io.to(roomId).emit("message-seen", {
        messageId,
        userId,
      });
    });

    socket.on("disconnect", () => {
      console.log("User disconnected");
    });
  });
};
