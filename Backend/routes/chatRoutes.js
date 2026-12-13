import express from 'express';
import { protect } from '../middlewares/authMiddleware.js';
import { accessChat, addIntoGroup, createGroupChat, fetchChats, removeFromGroup, renameGroup } from '../controller/chatControllers.js';

export const chatRoutes = express.Router()

chatRoutes.route('/').post(protect, accessChat)
chatRoutes.route('/').get(protect, fetchChats)
chatRoutes.route('/group').post(protect, createGroupChat)
chatRoutes.route('/rename').put(protect, renameGroup)
chatRoutes.route('/groupadd').put(protect, addIntoGroup)
chatRoutes.route('/groupremove').put(protect, removeFromGroup)