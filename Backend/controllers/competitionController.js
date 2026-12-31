
const mongoose = require("mongoose");

const User = require("../models/User");
const Habit = require("../models/Habit");
const DailyLog = require("../models/DailyLog");

const calculateConsistency = require("../utils/consistencyCalculator");

const getToday = () => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: process.env.APP_TIMEZONE || "Asia/Kolkata",
  }).format(new Date());
};

const getMonthlyCompetition = async (req, res) => {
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

    // Read the two fixed participant IDs from the server environment.
    const participantIds = (
      process.env.COMPETITOR_USER_IDS || ""
    )
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);

    if (
      participantIds.length !== 2 ||
      participantIds.some((id) => !mongoose.Types.ObjectId.isValid(id)) ||
      new Set(participantIds).size !== 2
    ) {
      return res.status(500).json({
        success: false,
        message:
          "Competition is not configured correctly. Configure exactly two valid user IDs.",
      });
    }

    // Only the two configured accounts can access this endpoint.
    const isParticipant = participantIds.some(
      (id) => id === req.user.id
    );

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: "You are not part of this private competition.",
      });
    }

    const firstDate =
      `${year}-${String(month).padStart(2, "0")}-01`;

    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

    const lastDate =
      `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

    const today = getToday();

    // Fetch only the two configured users.
    const users = await User.find({
      _id: { $in: participantIds },
    }).select("name profilePhoto gymSchedule");

    if (users.length !== 2) {
      return res.status(404).json({
        success: false,
        message:
          "Both competition accounts must exist before the leaderboard can load.",
      });
    }

    const participants = await Promise.all(
      users.map(async (user) => {
        const habits = await Habit.find({
          userId: user._id,
          startDate: { $lte: lastDate },
          $or: [
            { endDate: null },
            { endDate: { $gte: firstDate } },
          ],
        });

        const dailyLogs = await DailyLog.find({
          userId: user._id,
          date: {
            $gte: firstDate,
            $lte: lastDate,
          },
        });

        const progress = calculateConsistency({
          year,
          month,
          today,
          gymDays: user.gymSchedule?.days || [],
          habits,
          dailyLogs,
        });

        return {
          userId: user._id,
          name: user.name,
          profilePhoto: user.profilePhoto || "",

          score: progress.score,
          completed: progress.completed,
          missed: progress.missed,
          pending: progress.pending,
          excluded: progress.excluded,

          gym: progress.byCategory.gym,
          habits: progress.byCategory.habits,
        };
      })
    );

    // Highest score comes first. A null score is placed last.
    participants.sort((a, b) => {
      if (a.score === null && b.score === null) return 0;
      if (a.score === null) return 1;
      if (b.score === null) return -1;

      return b.score - a.score;
    });

    // Assign equal ranks to equal scores.
    let previousScore = null;
    let currentRank = 0;

    participants.forEach((participant, index) => {
      if (
        participant.score !== null &&
        participant.score !== previousScore
      ) {
        currentRank = index + 1;
      }

      participant.rank =
        participant.score === null ? null : currentRank;

      previousScore = participant.score;
    });

    return res.status(200).json({
      success: true,
      competition: "FitStreak Private Challenge",
      year,
      month,
      participantCount: participants.length,
      leaderboard: participants,
    });
  } catch (error) {
    console.error("Competition error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load the competition leaderboard.",
    });
  }
};

module.exports = {
  getMonthlyCompetition,
};
