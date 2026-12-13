import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userModel = mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    pic: { 
        type: String, 
        default: "https://res.cloudinary.com/tnrvpapi/image/upload/v1794543450/gcqjwampjtzndh521mi3.png" 
    }
}, { timestamps: true });

// 1. Use a regular function so 'this' refers to the user document
userModel.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

// 2. Use a regular function and check this.isModified('password')
userModel.pre('save', async function () {
    // Only hash the password if it has been modified (or is new)
    if (!this.isModified('password')) {
        return;
    }

    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

const User = mongoose.model("User", userModel);
export default User;
