const mongoose = require("mongoose");

const { Schema } = mongoose;

const UserSchema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 3,
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },

  password: {
    type: String,
    required: true,
  },

  profilePhoto: {
    type: String,
    default: "",
  },

  date: {
    type: Date,
    default: Date.now,
  },

  gymSchedule: {
    days: {
      type: [Number],
      default: [],
      validate: {
        validator: function (days) {
          return (
            days.every(
              (day) => Number.isInteger(day) && day >= 0 && day <= 6,
            ) && new Set(days).size === days.length
          );
        },
        message: "Invalid gym schedule",
      },
    },
  },

  goals: {
    waterTarget: {
      type: Number,
      default: 3,
      min: 0,
    },

    dailyStepTarget: {
      type: Number,
      default: 8000,
      min: 0,
    },
  },
});

const User = mongoose.model("user", UserSchema);

module.exports = User;
