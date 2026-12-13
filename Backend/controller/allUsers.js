import asyncHandler from 'express-async-handler'
import User from '../models/user.js';

export const allUsers = asyncHandler(async(req,res)=>{
    const keyword = req.query.search? {
        // check weather any one of them is true
        $or:[
            {name: {$regex: req.query.search, $options: "i"}},
            {email: {$regex: req.query.search, $options: "i"}}
        ]
    }
    :{}; // else do nothing

    const users = await User.find(keyword).find({_id:{$ne:req.user._id}})
    res.send(users)
    
})