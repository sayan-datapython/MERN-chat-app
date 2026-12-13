import express from 'express';
import { registerUser } from "../controller/registeruser.js";
import { authUser } from '../controller/authUser.js';
import { allUsers } from '../controller/allUsers.js';
import { protect } from '../middlewares/authMiddleware.js';
export const userRoutes = express.Router();

userRoutes.route('/').post(registerUser).get(protect,allUsers)
userRoutes.post('/login',authUser)