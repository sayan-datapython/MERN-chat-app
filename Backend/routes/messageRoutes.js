import express from 'express'
import { allMessges, sendMessage } from '../controller/messageControlers.js'
import { protect } from '../middlewares/authMiddleware.js'


export const messageRoutes = express.Router()


messageRoutes.route('/').post(protect,sendMessage)
messageRoutes.route('/:chatId').get(protect,allMessges)
// messageRoutes.route('/:chatId').get(protect,allMessages)
