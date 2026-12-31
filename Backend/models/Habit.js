
const mongoose = require("mongoose");

const { Schema } = mongoose;

const HabitSchema = new Schema({

    userId: {
        type: Schema.Types.ObjectId,
        ref: "user",
        required: true,
        index: true
    },

    title: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 100
    },

    category: {
        type: String,
        enum: [
            "Fitness",
            "Nutrition",
            "Study",
            "Personal",
            "Health",
            "Other"
        ],
        default: "Other"
    },

    description: {
        type: String,
        default: "",
        maxlength: 300
    },

    frequency: {
        type: String,
        enum: ["daily", "weekly"],
        required: true,
        default: "daily"
    },

    scheduledDays: {
        type: [Number],
        default: [],
        validate: {
            validator: function(days) {
                return days.every(
                    day => Number.isInteger(day) &&
                    day >= 0 &&
                    day <= 6
                ) &&
                new Set(days).size === days.length;
            },
            message: "Scheduled days must be unique values between 0 and 6"
        }
    },

    startDate: {
        type: String,
        required: true,
        match: /^\d{4}-\d{2}-\d{2}$/
    },

    endDate: {
        type: String,
        default: null
    },

    active: {
        type: Boolean,
        default: true
    },

    createdAt: {
        type: Date,
        default: Date.now
    },

    updatedAt: {
        type: Date,
        default: Date.now
    }

});

HabitSchema.index({ userId: 1, active: 1 });

module.exports = mongoose.model("Habit", HabitSchema);
