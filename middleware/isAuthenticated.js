import jwt from "jsonwebtoken";
import { User } from "../model/userModel.js";

export const isAuthenticated = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        msg: "Authorization header missing or invalid",
      });
    }

    // Extract token
    const token = authHeader.split(" ")[1];

    // Verify token
    const decoded = jwt.verify(token, process.env.ACCESS_SECRET);

    // Find user by decoded id
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        msg: "Invalid token or user not found",
      });
    }

    // Attach user to request
    req.user = user;
    next();
    
  } catch (error) {
    return res.status(401).json({
      success: false,
      msg: "Invalid or expired token",
      error: error.message,
    });
  }
};
