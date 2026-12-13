import mongoose from 'mongoose'

//chatName
//isGroupChat
//users
//latestMessages
//admin

const chatModel = mongoose.Schema({
    chatName :{
        type: String,
        trim: true
    },
    isGroupChat : {
        type: Boolean,
        default: false
    },
    users : [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }],
    latestMessage : {
       type: mongoose.Schema.Types.ObjectId,
        ref: "Message"
    },
    groupAdmin : {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }

},{timeStamps: true})


const chat = mongoose.model("chat",chatModel)

export default chat