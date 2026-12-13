import asyncHandler from 'express-async-handler'
import chat from '../models/chatModel.js';
import User from '../models/user.js';



////////// API for creating or fetching one on one chat /////////////////
const accessChat = asyncHandler(async (req, res) => {
  const { userId } = req.body;

  if (!userId) {
    return res.status(400).json({ message: "UserId param not sent with request" });
  }

    let isChat = await chat.find({
    isGroupChat: false,
    users: { $all: [req.user._id, userId], $size: 2 },
  })
    .populate("users", "-password")
    .populate("latestMessage");

  isChat = await User.populate(isChat, {
    path: "latestMessage.sender",
    select: "name pic email",
  });

  if (isChat.length > 0) {
    // Return the single existing chat object, NOT the whole array!
    return res.send(isChat.at(0));
  } else {
    const chatData = {
      chatName: "sender",
      isGroupChat: false,
      users: [req.user._id, userId],
    };

    try {
      const createdChat = await chat.create(chatData);
      const fullChat = await chat.findOne({ _id: createdChat._id }).populate(
        "users",
        "-password"
      );
      return res.status(200).json(fullChat);
    } catch (error) {
      res.status(400);
      throw new Error(error.message);
    }
  }
});



////////// API for fetching all the chats for the user /////////////////
const fetchChats = asyncHandler(async (req, res) => {
  try {
    // FIX 1: Changed lowercase 'chat' to uppercase 'Chat'
    // FIX 2: Added 'await' instead of using '.then()'
    let results = await chat.find({ users: { $elemMatch: { $eq: req.user._id } } })
      .populate("users", "-password")
      .populate("groupAdmin", "-password")
      .populate("latestMessage")
      .sort({ updatedAt: -1 });

    results = await User.populate(results, {
      path: "latestMessage.sender",
      select: "name pic email",
    });

    res.status(200).send(results);
  } catch (error) {
    res.status(400);
    throw new Error(error.message);
  }
});

////////// API for creating a group chat ///////////////
const createGroupChat = asyncHandler(async (req, res) => {
  if (!req.body.users || !req.body.name) {
    return res.status(400).send({ message: "Please fill all the fields" });
  }

  let users;
  try {
    users =
      typeof req.body.users === "string"
        ? JSON.parse(req.body.users)
        : req.body.users;
  } catch (err) {
    return res.status(400).json({ message: "Invalid format for users" });
  }

  // Add the logged-in user ONLY if they weren't already selected in the modal
  const loggedInId = req.user._id.toString();
  if (!users.some((u) => (u._id || u).toString() === loggedInId)) {
    users.push(req.user._id);
  }

  // Require at least 3 total members (you + 2 others)
  if (users.length < 3) {
    return res
      .status(400)
      .send({ message: "More than 2 users are needed to create a group" });
  }

  try {
    const groupChat = await chat.create({
      chatName: req.body.name,
      users: users,
      isGroupChat: true, // Make sure chatModel.js also spells this 'isGroupChat'
      groupAdmin: req.user._id,
    });

    const fullGroupChat = await chat
      .findOne({ _id: groupChat._id })
      .populate("users", "-password")
      .populate("groupAdmin", "-password");

    return res.status(200).json(fullGroupChat);
  } catch (error) {
    res.status(400);
    throw new Error(error.message);
  }
});


////// API for renaming a group ////////
const renameGroup = asyncHandler(async(req,res)=>{
    const {chatId, chatName} = req.body
    // update the group name
    const updatedChat = await chat.findByIdAndUpdate(
        chatId,
        {chatName},{new: true} // for returning the new value
    ).populate("users", "-password").populate("groupAdmin", "-password")

    //if there is is nothing in the updated chat
    if(!updatedChat){
        res.status(400)
        throw new Error("Chat not found")
    }else{
        res.json(updatedChat) 
    }
})

///// API for adding new member in the group ///////
const addIntoGroup = asyncHandler(async(req,res)=>{
    const {chatId, userId} = req.body

    const addedUser = await chat.findByIdAndUpdate(
        chatId,{
            $push: {users: userId}, // push the new user into the users array
           
        }, {new: true} // for returning the latest field
    )
    .populate("users", "-password")
    .populate("groupAdmin", "-password")

    if(!addedUser){
        res.status(400)
        throw new Error("chat not found")
    }else{
        res.json(addedUser)
    }
})

///// API for removing a user from the group ///////
const removeFromGroup = asyncHandler(async(req,res)=>{
     const {chatId, userId} = req.body

    const removedUser = await chat.findByIdAndUpdate(
        chatId,{
            $pull: {users: userId}, // push the new user into the users array
           
        }, {new: true} // for returning the latest field
    )
    .populate("users", "-password")
    .populate("groupAdmin", "-password")

    if(!removedUser){
        res.status(400)
        throw new Error("chat not found")
    }else{
        res.json(removedUser)
    }
})

export {accessChat,fetchChats,createGroupChat,renameGroup,addIntoGroup,removeFromGroup}