const mongoose = require("mongoose");

const { Schema } = mongoose;

const DailyLogSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: "user",
    required: true,
  },

  // Store calendar dates as YYYY-MM-DD strings
  // to avoid timezone-related date shifts.
  date: {
    type: String,
    required: true,
    match: /^\d{4}-\d{2}-\d{2}$/,
  },

  gym: {
    status: {
      type: String,
      enum: ["completed", "rest", "missed", "not_planned"],
      default: "not_planned",
    },

    workoutType: {
      type: String,
      default: "",
    },

    duration: {
      type: Number,
      default: 0,
      min: 0,
    },

    notes: {
      type: String,
      default: "",
    },
  },

  walking: {
    completed: {
      type: Boolean,
      default: false,
    },

    steps: {
      type: Number,
      default: 0,
      min: 0,
    },

    duration: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  nutritionUpdatedAt: {
    type: Date,
    default: null,
  },
  nutrition: {
    waterIntake: {
      type: Number,
      default: 0,
      min: 0,
    },

    waterTarget: {
      type: Number,
      default: 3,
      min: 0,
    },

    dietFollowed: {
      type: Boolean,
      default: false,
    },

    proteinTargetMet: {
      type: Boolean,
      default: false,
    },

    fruitsVegetables: {
      type: Boolean,
      default: false,
    },

    junkFoodAvoided: {
      type: Boolean,
      default: false,
    },

    notes: {
      type: String,
      default: "",
    },
  },

  habitCompletions: [
    {
      habitId: {
        type: Schema.Types.ObjectId,
        ref: "Habit",
        required: true,
      },

      completed: {
        type: Boolean,
        default: false,
      },

      completedAt: {
        type: Date,
        default: null,
      },

      notes: {
        type: String,
        default: "",
      },
    },
  ],

  createdAt: {
    type: Date,
    default: Date.now,
  },

  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// One daily record per user per date
DailyLogSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("DailyLog", DailyLogSchema);
