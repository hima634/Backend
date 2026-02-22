import express from 'express';
import { Signup,Login, Verify, reVerify,Logout, refreshToken, getMe, addToFavorite, removeFromFavorite, getFavorites, updateProfile } from '../Controller/userController.js';
import { isAuthenticated } from '../middleware/isAuthenticated.js';
import  upload  from '../middleware/upload.js';

const userRoute=express.Router();

userRoute.post('/signup',Signup);
userRoute.get('/verify',Verify);
userRoute.get('/reverify',reVerify);
userRoute.post('/login',Login);
userRoute.post('/logout',Logout);

userRoute.put("/update-profile", isAuthenticated, upload.single("profilePic"), updateProfile);

userRoute.get("/me", isAuthenticated, getMe);

userRoute.post("/favorite/:itemId", isAuthenticated, addToFavorite);

userRoute.delete("/favorite/:itemId", isAuthenticated, removeFromFavorite);

userRoute.get("/favorites", isAuthenticated, getFavorites);

userRoute.get('/refresh-token',refreshToken);





export default userRoute; 