
const User = require("../models/User");
const Habit = require("../models/Habit");
const DailyLog = require("../models/DailyLog");

const calculateConsistency = require("../utils/consistencyCalculator");

const getToday = () => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: process.env.APP_TIMEZONE || "Asia/Kolkata",
  }).format(new Date());
};

const getMonthlyConsistency = async (req, res) => {
  try {
    const year = Number(req.params.year);
    const month = Number(req.params.month);

    if (
      !Number.isInteger(year) ||
      year < 2000 ||
      year > 2100 ||
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid year and month.",
      });
    }

    const today = getToday();

    const firstDate = `${year}-${String(month).padStart(2, "0")}-01`;

    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

    const lastDate = `${year}-${String(month).padStart(2, "0")}-${String(
      lastDay
    ).padStart(2, "0")}`;

    // Get user's gym schedule.
    const user = await User.findById(req.user.id).select(
      "gymSchedule"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // Get habits that overlap the selected month.
    const habits = await Habit.find({
      userId: req.user.id,
      startDate: { $lte: lastDate },
      $or: [
        { endDate: null },
        { endDate: { $gte: firstDate } },
      ],
    });

    // Get daily records for the selected month.
    const dailyLogs = await DailyLog.find({
      userId: req.user.id,
      date: {
        $gte: firstDate,
        $lte: lastDate,
      },
    });

    const result = calculateConsistency({
      year,
      month,
      today,
      gymDays: user.gymSchedule?.days || [],
      habits,
      dailyLogs,
    });

    return res.status(200).json({
      success: true,
      year,
      month,
      ...result,
    });
  } catch (error) {
    console.error("Monthly consistency error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to calculate monthly consistency.",
    });
  }
};

module.exports = {
  getMonthlyConsistency,
};
