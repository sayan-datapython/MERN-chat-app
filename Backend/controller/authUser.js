import asyncHandler from 'express-async-handler'
import generateToken from '../config/generateToken.js';
import User from '../models/user.js';

export const authUser = asyncHandler(async(req,res)=>{
    const {email,password} = req.body;

    const user = await User.findOne({email});  // finding the user with the email

    if(user && (await user.matchPassword(password))){
        res.json({
            _id : user._id,
            name : user.name,
            email: user.email,
            password: user.password,
            pic: user.pic,
            token: generateToken(user._id)
        });
    }else{
        res.status(400);
        throw new Error("Invalid Email or password")
    }
})