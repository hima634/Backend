import { check, validationResult } from "express-validator";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Item from "../model/itemModel.js";
import { User } from "../model/userModel.js";
import { mailVerfied } from "../Varified/mailVerified.js";
import itemModel from "../model/itemModel.js";
import cloudinary from "../config/cloudinary.js";
import streamifier from "streamifier";

export const Signup = [
  check("firstName")
    .trim()
    .isLength({ min: 3 })
    .withMessage("First Name must be at least 3 characters long")
    .matches(/^[A-Za-z]+$/)
    .withMessage("First Name must contain only letters"),

  check("lastName")
    .trim()
    .matches(/^[A-Za-z]*$/)
    .withMessage("Last Name must contain only letters"),

  check("email")
    .isEmail()
    .withMessage("Please enter a valid email address")
    .normalizeEmail(),

  check("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long")
    .matches(/[A-Z]/)
    .withMessage("Password must contain at least one uppercase letter")
    .matches(/[a-z]/)
    .withMessage("Password must contain at least one lowercase letter")
    .matches(/[0-9]/)
    .withMessage("Password must contain at least one number")
    .matches(/[!@#$%^&*(),.?":{}|<>]/)
    .withMessage("Password must contain at least one special character"),

  // ✅ Signup Controller
  async (req, res) => {
    try {
      const { firstName, lastName, email, password } = req.body;

      // ✅ Validation Errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(422).json({
          success: false,
          errors: errors.array().map((err) => err.msg),
        });
      }

      // ✅ Check Existing User
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          msg: "User already exists",
        });
      }

      // ✅ Hash Password
      const hashPassword = await bcrypt.hash(password, 12);

      // ✅ Create User
      const newUser = new User({
        firstName,
        lastName,
        email,
        password: hashPassword,
      });

      await newUser.save();

      // ✅ Generate Email Verification Token
      // const token = jwt.sign( { id: newUser._id },
      //   process.env.SECRET_KEY,
      //   { expiresIn: "10m" }
      // );
      // newUser.verificationToken = token;
      //  newUser.save();


      // ✅ Send Verification Mail
      // await mailVerfied(token, email);

      return res.status(201).json({
        success: true,
        msg: "User registered successfully. .",
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: "Registration failed",
        error: err.message,
      });
    }
  },
];

export const Verify=async(req,res)=>{
    try {

    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(400).json({
        success: false,
        msg: "Authorization header missing",
      });
    }

    // Header format: Bearer token
    const token = authHeader.split(" ")[1];
  
      const decoded = jwt.verify(token, process.env.SECRET_KEY);
  
      // Find user
      const user = await User.findById(decoded.id);
  
      if (!user) {
        return res.status(400).json({
          success: false,
          msg: "Invalid token or user not found",
        });
      }
  
      // Already verified
      if (user.isVerified) {
        return res.status(200).json({
          success: true,
          msg: "Email already verified",
        });
      }
  
      // Update verification
      user.isVerified = true;
      user.verificationToken = "";
      await user.save();
  
      return res.status(200).json({
        success: true,
        msg: "Email verified successfully 🎉",
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        msg: "Token expired or invalid",
      });
    }
  };

export const reVerify=async(req,res)=>{
   try {
      const {email}=req.body;
      const user=await User.findOne({email})
      if (!user) {
        return res.status(404).json({
          success: false,
          msg: "User not found",
        });
      }
      // ✅ If already verified
    if (user.isVerified) {
      return res.status(400).json({
        success: false,
        msg: "Email already verified",
      });
    }
    const token = jwt.sign(
      { id: user._id },
      process.env.SECRET_KEY,
      { expiresIn: "2h" }
    );

    // ✅ Save token in DB
    user.verificationToken = token;
    await user.save();

    // ✅ Send verification mail again
    await mailVerfied(token, email);

    return res.status(200).json({
      success: true,
      msg: "Verification email resent successfully 📩",
    });
  
   } catch (error) {
     res.status(500).json({
       success:false,
       msg:error.message
     })
   }
}


export const Login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        msg: "Email and password are required",
      });
    }

    const existingUser = await User.findOne({ email }).select("+password");


    if (!existingUser) {
      return res.status(404).json({
        success: false,
        msg: "User does not exist",
      });
    }

    // if (!existingUser.isVerified) {
    //   return res.status(403).json({
    //     success: false,
    //     msg: "Please verify your email before login",
    //   });
    // }

    // ✅ 4. Compare password
    const isValidPassword = await bcrypt.compare(
      password,
      existingUser.password
    );

    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        msg: "Invalid email or password",
      });
    }


    // ✅ 5. Generate Access Token (short life)
    const accessToken = jwt.sign(
      { id: existingUser._id },
      process.env.ACCESS_SECRET,
      { expiresIn: "2h" }
    );
 

    const refreshToken = jwt.sign(
      { id: existingUser._id },
      process.env.REFRESH_SECRET,
      { expiresIn: "7d" }
    );
    
    existingUser.refreshToken = refreshToken;
    await existingUser.save();
   
    // ✅ 8. Send refresh token in HTTP-only cookie
    const isProduction = process.env.NODE_ENV === "production";

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: isProduction, 
      sameSite: isProduction ? "none" : "lax",
    });
    
    

    return  res.status(200).json({
      success: true,
      accessToken,
      user:{
        id:existingUser._id,
        firstName:existingUser.firstName,
        lastName:existingUser.lastName,
        email:existingUser.email,
        profilePic:existingUser.profilePic,
        profilePicPublicId:existingUser.profilePicPublicId,
        role:existingUser.role,
        createdAt:existingUser.createdAt,
        wishlist:existingUser.wishlist
      }
    });
    
  } catch (error) {
    return res.status(500).json({
      success: false,
      msg: "Login failed",
      error: error.message,
    });
  }
};

export const getMe = async (req, res) => {
  try {
    // Safety check
    if (!req.user) {
      return res.status(401).json({
        success: false,
        msg: "Unauthorized",
      });
    }

    const userId = req.user._id;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        msg: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        profilePic: user.profilePic,
        profilePicPublicId: user.profilePicPublicId,
        role: user.role,
        createdAt:user.createdAt,
        wishlist: user.wishlist.map(id => id.toString()), // ⭐ important
      },
    });

  } catch (error) {
    console.log("GET ME ERROR:", error.message);

    return res.status(500).json({
      success: false,
      msg: "Server error",
    });
  }
};


export const updateProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    const { firstName, lastName, phone } = req.body;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, msg: "User not found" });
    }

    // ---------- Upload Image to Cloudinary ----------
    if (req.file) {
      // Delete old image
      if (user.profilePicPublicId) {
        await cloudinary.uploader.destroy(user.profilePicPublicId);
      }

      const streamUpload = () =>
        new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { folder: "profiles" },
            (error, result) => {
              if (result) resolve(result);
              else reject(error);
            }
          );
          streamifier.createReadStream(req.file.buffer).pipe(stream);
        });

      const result = await streamUpload();

      user.profilePic = result.secure_url;
      user.profilePicPublicId = result.public_id;
    }

    // ---------- Update Fields ----------
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (phone) user.phone = phone;

    await user.save();

    return res.status(200).json({
      success: true,
      msg: "Profile updated",
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        profilePic: user.profilePic,
      },
    });
  } catch (error) {
    console.error("UPDATE PROFILE ERROR:", error);
    return res.status(500).json({ success: false, msg: "Server Error" });
  }
};



export const Logout = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        msg: "No refresh token provided",
      });
    }
    // 1️⃣ Verify refresh token
    const decoded = jwt.verify(refreshToken, process.env.REFRESH_SECRET);

    // 2️⃣ Find the user with this refresh token
    const user = await User.findOne({ _id: decoded.id}).select("+refreshToken");

    if (!user || refreshToken!== user.refreshToken) {
      return res.status(400).json({
        success: false,
        msg: "Invalid refresh token",
      });
    }

    // 3️⃣ Remove refresh token from DB
    user.refreshToken = "";
    await user.save();

    // 4️⃣ Clear cookie on client
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: false, // set true in production
      sameSite: "Lax",
    });

    return res.status(200).json({
      success: true,
      msg: "Logout successful",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      msg: "Logout failed",
      error: error.message,
    });
  }
};



export const refreshToken = async (req, res) => {
  try {
    // 1️⃣ Get refresh token from cookie
    const token = req.cookies.refreshToken;

    // ⭐ If no refresh token → user simply not logged in (NOT ERROR)
    if (!token) {
      return res.status(200).json({
        success: false,
        msg: "No refresh token",
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.REFRESH_SECRET);
    } catch (err) {
      return res.status(401).json({
        success: false,
        msg: "Refresh token expired",
      });
    }

    // 2️⃣ Check DB token match
    const user = await User.findById(decoded.id).select("+refreshToken");

    if (!user || user.refreshToken !== token) {
      return res.status(401).json({
        success: false,
        msg: "Invalid refresh token",
      });
    }

    // 3️⃣ Generate new access token
    const accessToken = jwt.sign(
      { id: user._id },
      process.env.ACCESS_SECRET,
      { expiresIn: "2h" }
    );

    // 4️⃣ Send response
    return res.status(200).json({
      success: true,
      accessToken,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        profilePic: user.profilePic,
        profilePicPublicId: user.profilePicPublicId,
        role: user.role,
        createdAt:user.createdAt,
        wishlist: user.wishlist.map(id => id.toString()), // ⭐ important
      },
      msg: "Access token refreshed",
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      msg: "Failed to refresh token",
    });
  }
};


export const addToFavorite = async (req, res) => {
  try {
    // ✅ Logged-in user from middleware
    const userId = req.user._id;

    // ✅ Item id from params
    const { itemId } = req.params;

    // ✅ Check item exists
    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({
        success: false,
        msg: "Item not found",
      });
    }

    // ✅ Find user
    const user = await User.findById(userId);

    // ✅ Already in favorites?
    if (user.wishlist.includes(itemId)) {
      return res.status(400).json({
        success: false,
        msg: "Item already in favorites",
      });
    }

    // ✅ Push item into favorites
    user.wishlist.push(itemId);
    await user.save();

    return res.status(200).json({
      success: true,
      msg: "Item added to favorites ❤️",
      wishlist: user.wishlist,
    });
  } catch (error) {
    console.log("ADD FAVORITE ERROR:", error);

    return res.status(500).json({
      success: false,
      msg: "Server error while adding favorite",
    });
  }
};


export const getFavorites = async (req, res) => {
  try {
    // ✅ Logged-in user id from middleware
    const userId = req.user._id;

    // ✅ Find user + populate wishlist items
    const user = await User.findById(userId).populate({
      path: "wishlist",
      select: "title price images location category subItem ownerId createdAt",
    });
     
  

    if (!user) {
      return res.status(404).json({
        success: false,
        msg: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      wishlist: user.wishlist, // full items
    });
  } catch (error) {
    console.log("GET FAVORITES ERROR:", error);

    return res.status(500).json({
      success: false,
      msg: "Server error while fetching favorites",
      error: error.message,
    });
  }
};




export const removeFromFavorite = async (req, res) => {
  try {
    const userId = req.user._id;
    const { itemId } = req.params;

    // ✅ Check item exists
    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({
        success: false,
        msg: "Item not found",
      });
    }

    // ✅ Find User
    const user = await User.findById(userId);

    // ✅ If favorites empty
    if (!user.wishlist || user.wishlist.length === 0) {
      return res.status(400).json({
        success: false,
        msg: "wishlist list is empty",
      });
    }

    // ✅ Check if item is in favorites
    if (!user.wishlist.includes(itemId)) {
      return res.status(400).json({
        success: false,
        msg: "Item not in wishlist",
      });
    }

    // ✅ Remove item
    user.wishlist = user.wishlist.filter(
      (favId) => favId.toString() !== itemId.toString()
    );

    await user.save();

    return res.status(200).json({
      success: true,
      msg: "Removed from wishlist ❌",
      wishlist: user.wishlist,
    });
  } catch (error) {
    console.log("REMOVE FAVORITE ERROR:", error);

    return res.status(500).json({
      success: false,
      msg: "Server error while removing favorite",
    });
  }
};
