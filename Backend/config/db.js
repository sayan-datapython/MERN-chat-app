import mongoose from 'mongoose'

const connectdb = async ()=>{
    try {
        const connect = await mongoose.connect(process.env.MONGO_URI);
        console.log("Database connected successfully");
        
    } catch (error) {
        console.log(error);
        
    }
}

export default connectdb