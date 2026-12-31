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
      lastDay,
    ).padStart(2, "0")}`;

    // Get user's gym schedule.
    const user = await User.findById(req.user.id).select("gymSchedule");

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
      $or: [{ endDate: null }, { endDate: { $gte: firstDate } }],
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

const getWeekStart = (dateString) => {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  const weekday = date.getUTCDay();
  const daysSinceMonday = (weekday + 6) % 7;

  date.setUTCDate(date.getUTCDate() - daysSinceMonday);

  return date.toISOString().slice(0, 10);
};

const isScheduledHabit = (habit, date) => {
  if (date < habit.startDate) return false;
  if (habit.endDate && date > habit.endDate) return false;
  if (habit.archivedAt && date > habit.archivedAt) return false;

  if (habit.frequency === "daily") return true;

  const [year, month, day] = date.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();

  return habit.scheduledDays.includes(weekday);
};

const calculateRate = (completed, missed) => {
  const eligible = completed + missed;

  return eligible === 0 ? null : Math.round((completed / eligible) * 100);
};

const calculateStreaks = (days) => {
  let currentStreak = 0;
  let longestStreak = 0;
  let runningStreak = 0;

  // Current streak: read backwards from the latest date.
  for (let i = days.length - 1; i >= 0; i--) {
    const day = days[i];

    // No planned activity: neutral day.
    if (day.planned === 0) continue;

    // Today's incomplete activities are not failures yet.
    if (day.pending > 0) continue;

    // A missed activity breaks the streak.
    if (day.missed > 0) break;

    currentStreak++;
  }

  // Longest streak within this selected month.
  for (const day of days) {
    if (day.planned === 0) continue;

    // Ignore today's unfinished commitments.
    if (day.pending > 0) continue;

    if (day.missed > 0) {
      runningStreak = 0;
      continue;
    }

    if (day.completed > 0) {
      runningStreak++;
      longestStreak = Math.max(longestStreak, runningStreak);
    }
  }

  return {
    currentStreak,
    longestStreak,
  };
};

const getMonthlyDashboard = async (req, res) => {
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

    const lastDate = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

    const calculationEnd = today < lastDate ? today : lastDate;

    const user = await User.findById(req.user.id).select("gymSchedule");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const habits = await Habit.find({
      userId: req.user.id,
      startDate: { $lte: lastDate },
      $or: [{ endDate: null }, { endDate: { $gte: firstDate } }],
    });

    const dailyLogs = await DailyLog.find({
      userId: req.user.id,
      date: {
        $gte: firstDate,
        $lte: lastDate,
      },
    });

    const logsByDate = new Map(dailyLogs.map((log) => [log.date, log]));

    const gymDays = user.gymSchedule?.days || [];

    const totals = {
      completed: 0,
      missed: 0,
      pending: 0,
      excluded: 0,
    };

    const gymStats = {
      completed: 0,
      missed: 0,
      pending: 0,
      excluded: 0,
    };

    const habitStats = {
      completed: 0,
      missed: 0,
      pending: 0,
    };

    const habitBreakdown = habits.map((habit) => ({
      habitId: habit._id,
      title: habit.title,
      category: habit.category,
      completed: 0,
      missed: 0,
      pending: 0,
    }));

    const habitStatsById = new Map(
      habitBreakdown.map((item) => [item.habitId.toString(), item]),
    );

    const dailyProgress = [];
    const weeklyMap = new Map();

    if (calculationEnd >= firstDate) {
      const [sy, sm, sd] = firstDate.split("-").map(Number);
      const [ey, em, ed] = calculationEnd.split("-").map(Number);

      const start = Date.UTC(sy, sm - 1, sd);
      const end = Date.UTC(ey, em - 1, ed);

      for (let timestamp = start; timestamp <= end; timestamp += 86400000) {
        const date = new Date(timestamp).toISOString().slice(0, 10);
        const weekday = new Date(timestamp).getUTCDay();
        const log = logsByDate.get(date);

        const day = {
          date,
          planned: 0,
          completed: 0,
          missed: 0,
          pending: 0,
          excluded: 0,
        };

        // Gym statistics
        if (gymDays.includes(weekday)) {
          const status = log?.gym?.status;

          if (status === "rest") {
            day.excluded++;
            totals.excluded++;
            gymStats.excluded++;
          } else {
            day.planned++;
            if (status === "completed") {
              day.completed++;
              totals.completed++;
              gymStats.completed++;
            } else if (date === today) {
              day.pending++;
              totals.pending++;
              gymStats.pending++;
            } else {
              day.missed++;
              totals.missed++;
              gymStats.missed++;
            }
          }
        }

        // Custom habit statistics
        for (const habit of habits) {
          if (!isScheduledHabit(habit, date)) continue;

          day.planned++;

          const completion = log?.habitCompletions?.find(
            (item) => item.habitId?.toString() === habit._id.toString(),
          );

          const habitStat = habitStatsById.get(habit._id.toString());

          if (completion?.completed) {
            day.completed++;
            totals.completed++;
            habitStats.completed++;
            habitStat.completed++;
          } else if (date === today) {
            day.pending++;
            totals.pending++;
            habitStats.pending++;
            habitStat.pending++;
          } else {
            day.missed++;
            totals.missed++;
            habitStats.missed++;
            habitStat.missed++;
          }
        }

        dailyProgress.push(day);

        // Group daily data into Monday-starting calendar weeks.
        const weekStart = getWeekStart(date);

        if (!weeklyMap.has(weekStart)) {
          weeklyMap.set(weekStart, {
            weekStarting: weekStart,
            completed: 0,
            missed: 0,
            pending: 0,
            planned: 0,
          });
        }

        const week = weeklyMap.get(weekStart);

        week.completed += day.completed;
        week.missed += day.missed;
        week.pending += day.pending;
        week.planned += day.planned;
      }
    }

    const streaks = calculateStreaks(dailyProgress);

    const habitDetails = habitBreakdown.map((habit) => ({
      ...habit,
      completionRate: calculateRate(habit.completed, habit.missed),
    }));

    const weeklyProgress = Array.from(weeklyMap.values()).map((week) => ({
      ...week,
      completionRate: calculateRate(week.completed, week.missed),
    }));

    return res.status(200).json({
      success: true,
      year,
      month,

      overview: {
        consistencyScore: calculateRate(totals.completed, totals.missed),
        completed: totals.completed,
        missed: totals.missed,
        pending: totals.pending,
        excluded: totals.excluded,
        eligibleActivities: totals.completed + totals.missed,
      },

      streaks,

      gym: {
        ...gymStats,
        attendanceRate: calculateRate(gymStats.completed, gymStats.missed),
      },

      habits: {
        ...habitStats,
        details: habitDetails,
      },

      weeklyProgress,
      dailyProgress,
    });
  } catch (error) {
    console.error("Monthly dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load dashboard analytics.",
    });
  }
};

module.exports = {
  getMonthlyConsistency,
  getMonthlyDashboard,
};