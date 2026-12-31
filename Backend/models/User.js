
const mongoose = require("mongoose");

const { Schema } = mongoose;

const UserSchema = new Schema({

    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 3
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true
    },

    profilePhoto: {
        type: String,
        default: ""
    },

    date: {
        type: Date,
        default: Date.now
    }

});

const User = mongoose.model("user", UserSchema);

module.exports = User;
