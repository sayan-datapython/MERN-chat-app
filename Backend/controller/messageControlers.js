import asyncHandler from 'express-async-handler'
import Message from '../models/message.js';
import chat from '../models/chatModel.js';



////////// API for sendign a message/////////////////
const sendMessage = asyncHandler(async (req, res) => {
  const { content, chatId } = req.body;

  if (!content || !chatId) {
    return res.status(400).json({ message: "Invalid data passed into request" });
  }

  try {
    let newMessage = {
      sender: req.user._id,
      content: content,
      chat: chatId,
    };

    let message = await Message.create(newMessage);

    message = await message.populate("sender", "name pic");
    message = await message.populate({
      path: "chat",
      populate: { path: "users", select: "name pic email" },
    });

    await chat.findByIdAndUpdate(chatId, { latestMessage: message._id });

    res.json(message);
  } catch (error) {
    res.status(400);
    throw new Error(error.message); // This matches your error log!
  }
});


//////////API for viewing all the messages for a particular chat///////
const allMessges = asyncHandler(async(req,res)=>{

    try {
         const messages = await Message.find({chat: req.params.chatId})
             .populate("sender", "name email pic")
             .populate("chat")

             res.json(messages)
    } catch (error) {
        res.status(400)
        throw new Error(error.message)
    }
   
})

export {sendMessage,allMessges}