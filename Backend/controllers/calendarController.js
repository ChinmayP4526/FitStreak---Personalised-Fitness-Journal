const User = require("../models/User");
const Habit = require("../models/Habit");
const DailyLog = require("../models/DailyLog");

// Get today's date in the configured application timezone
const getToday = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: process.env.APP_TIMEZONE || "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = {};

  parts.forEach((part) => {
    values[part.type] = part.value;
  });

  return `${values.year}-${values.month}-${values.day}`;
};

// Validate calendar date
const isValidDate = (date) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const [year, month, day] = date.split("-").map(Number);

  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
};

// Check habit schedule
const isHabitScheduled = (habit, date) => {
  if (date < habit.startDate || (habit.endDate && date > habit.endDate)) {
    return false;
  }

  if (habit.archivedAt && date > habit.archivedAt) {
    return false;
  }

  if (habit.frequency === "daily") {
    return true;
  }

  const dayOfWeek = new Date(`${date}T00:00:00Z`).getUTCDay();

  return habit.scheduledDays.includes(dayOfWeek);
};

// Determine activity status
const getActivityStatus = (date, completed, today) => {
  if (completed) {
    return "completed";
  }

  if (date < today) {
    return "missed";
  }

  if (date === today) {
    return "pending";
  }

  return "upcoming";
};

// GET MONTHLY CALENDAR
exports.getMonthlyCalendar = async (req, res) => {
  try {
    const userId = req.user.id;

    const year = Number(req.params.year);
    const month = Number(req.params.month);

    // Validate year and month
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
        error: "Invalid year or month",
      });
    }

    const today = getToday();

    const startDate = `${year}-${String(month).padStart(2, "0")}-01`;

    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

    const endDate = `${year}-${String(month).padStart(2, "0")}-${daysInMonth}`;

    // Fetch user
    const user = await User.findById(userId).select("gymSchedule goals");

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "User not found",
      });
    }

    // Fetch habits that overlap this month.
    // Archived habits are included for historical records.
    const habits = await Habit.find({
      userId,

      startDate: {
        $lte: endDate,
      },

      $or: [{ endDate: null }, { endDate: { $gte: startDate } }],
    }).sort({ createdAt: 1 });

    // Fetch daily logs for the requested month
    const dailyLogs = await DailyLog.find({
      userId,

      date: {
        $gte: startDate,
        $lte: endDate,
      },
    });

    // Organise logs by date
    const logMap = new Map();

    dailyLogs.forEach((log) => {
      logMap.set(log.date, log);
    });

    const gymDays = user.gymSchedule?.days || [];

    const calendar = [];

    let totalPlanned = 0;
    let totalCompleted = 0;
    let totalMissed = 0;
    let totalPending = 0;

    let gymCompleted = 0;
    let gymMissed = 0;

    let habitCompleted = 0;
    let habitMissed = 0;

    // Generate every day of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

      const log = logMap.get(date);

      const dayOfWeek = new Date(`${date}T00:00:00Z`).getUTCDay();

      const activities = [];

      let plannedCount = 0;
      let completedCount = 0;
      let missedCount = 0;
      let pendingCount = 0;

      // GYM TRACKING
      const gymPlanned = gymDays.includes(dayOfWeek);

      let gymStatus = "rest";

      if (gymPlanned) {
        plannedCount++;
        totalPlanned++;

        const savedStatus = log?.gym?.status;

        if (savedStatus === "completed") {
          gymStatus = "completed";
        } else if (savedStatus === "rest") {
          gymStatus = "rest";
          plannedCount--;
          totalPlanned--;
        } else {
          gymStatus = getActivityStatus(date, false, today);
        }

        if (gymStatus === "completed") {
          completedCount++;
          totalCompleted++;
          gymCompleted++;
        } else if (gymStatus === "missed") {
          missedCount++;
          totalMissed++;
          gymMissed++;
        } else if (gymStatus === "pending" || gymStatus === "upcoming") {
          if (gymStatus === "pending") {
            pendingCount++;
            totalPending++;
          }
        }
      }

      activities.push({
        type: "gym",
        title: gymPlanned ? "Gym Session" : "Rest Day",
        planned: gymPlanned,
        status: gymStatus,
        details: gymPlanned ? log?.gym || null : null,
      });

      // HABIT TRACKING
      const dayHabits = habits.filter((habit) => isHabitScheduled(habit, date));

      for (const habit of dayHabits) {
        plannedCount++;
        totalPlanned++;

        const completion = log?.habitCompletions?.find(
          (item) => item.habitId.toString() === habit._id.toString(),
        );

        const isCompleted = completion?.completed === true;

        const status = getActivityStatus(date, isCompleted, today);

        if (status === "completed") {
          completedCount++;
          totalCompleted++;
          habitCompleted++;
        } else if (status === "missed") {
          missedCount++;
          totalMissed++;
          habitMissed++;
        } else if (status === "pending") {
          pendingCount++;
          totalPending++;
        }

        activities.push({
          type: "habit",
          habitId: habit._id,
          title: habit.title,
          category: habit.category,
          planned: true,
          status,
          notes: completion?.notes || "",
        });
      }

      // NUTRITION TRACKING
      const nutrition = log?.nutrition || null;

      // Nutrition is shown as tracked/untracked.
      // It is not counted as a missed planned activity
      // until a separate nutrition schedule is configured.

      calendar.push({
        date,
        day,
        dayOfWeek,

        summary: {
          planned: plannedCount,
          completed: completedCount,
          missed: missedCount,
          pending: pendingCount,
        },

        gym: gymStatus,

        activities,

        nutrition: {
          tracked: !!log?.nutritionUpdatedAt,
          data: nutrition,
        },

        walking: log?.walking || null,
      });
    }

    return res.status(200).json({
      success: true,

      year,
      month,

      today,

      totalDays: daysInMonth,

      summary: {
        totalPlanned,
        totalCompleted,
        totalMissed,
        totalPending,

        gymCompleted,
        gymMissed,

        habitCompleted,
        habitMissed,
      },

      calendar,
    });
  } catch (error) {
    console.error("Monthly Calendar Error:", error.message);

    return res.status(500).json({
      success: false,
      error: "Unable to generate monthly calendar",
    });
  }
};
