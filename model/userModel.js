import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
    },

    lastName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      select: false, // don't return by default
    },

    phone: {
      type: String,
      default: "",
      sparse: true,
    },

    profilePic: {
      type: String, // Cloudinary URL
      default: "",
    },

    profilePicPublicId: {
      type: String, // Cloudinary image id
      default: "",
    },
    wishlist: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Item",
      },
    ],

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
     
    isVerified: {
      type: Boolean,
      default: false,
    },
    verificationToken:{
      type:String,
      default:"",
      select: false,
    },
    
    refreshToken:{
     type:String,
     default:"",
     select: false,
    }
  },
  { timestamps: true }
);

export const User=mongoose.model("User",userSchema);