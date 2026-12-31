
const getWeekday = (dateString) => {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
};

const isHabitScheduled = (habit, date) => {
  if (date < habit.startDate) return false;

  if (habit.endDate && date > habit.endDate) return false;

  if (habit.archivedAt && date > habit.archivedAt) return false;

  if (habit.frequency === "daily") return true;

  return habit.scheduledDays.includes(getWeekday(date));
};

const createCounter = () => ({
  completed: 0,
  missed: 0,
  pending: 0,
  excluded: 0,
});

const calculateConsistency = ({
  year,
  month,
  today,
  gymDays,
  habits,
  dailyLogs,
}) => {
  const firstDate = `${year}-${String(month).padStart(2, "0")}-01`;

  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const monthEnd = `${year}-${String(month).padStart(2, "0")}-${String(
    lastDay
  ).padStart(2, "0")}`;

  // Never include future dates in the calculation.
  const calculationEnd = today < monthEnd ? today : monthEnd;

  const logsByDate = new Map(
    dailyLogs.map((log) => [log.date, log])
  );

  const totals = createCounter();

  const byCategory = {
    gym: createCounter(),
    habits: createCounter(),
  };

  const dailyScores = [];

  if (calculationEnd < firstDate) {
    return {
      score: null,
      completed: 0,
      missed: 0,
      pending: 0,
      excluded: 0,
      eligibleActivities: 0,
      byCategory,
      dailyScores,
      message: "No planned activities are available for this period yet.",
    };
  }

  const [startYear, startMonth, startDay] = firstDate
    .split("-")
    .map(Number);

  const [endYear, endMonth, endDay] = calculationEnd
    .split("-")
    .map(Number);

  const start = Date.UTC(startYear, startMonth - 1, startDay);
  const end = Date.UTC(endYear, endMonth - 1, endDay);

  for (let timestamp = start; timestamp <= end; timestamp += 86400000) {
    const date = new Date(timestamp).toISOString().slice(0, 10);
    const weekday = new Date(timestamp).getUTCDay();

    const log = logsByDate.get(date);

    let dayCompleted = 0;
    let dayMissed = 0;
    let dayPending = 0;

    // Gym calculation
    if (gymDays.includes(weekday)) {
      const gymStatus = log?.gym?.status;

      if (gymStatus === "rest") {
        totals.excluded++;
        byCategory.gym.excluded++;
      } else if (gymStatus === "completed") {
        totals.completed++;
        byCategory.gym.completed++;
        dayCompleted++;
      } else if (date === today) {
        totals.pending++;
        byCategory.gym.pending++;
        dayPending++;
      } else {
        totals.missed++;
        byCategory.gym.missed++;
        dayMissed++;
      }
    }

    // Custom habit calculation
    for (const habit of habits) {
      if (!isHabitScheduled(habit, date)) continue;

      const completion = log?.habitCompletions?.find(
        (item) => item.habitId?.toString() === habit._id.toString()
      );

      if (completion?.completed) {
        totals.completed++;
        byCategory.habits.completed++;
        dayCompleted++;
      } else if (date === today) {
        totals.pending++;
        byCategory.habits.pending++;
        dayPending++;
      } else {
        totals.missed++;
        byCategory.habits.missed++;
        dayMissed++;
      }
    }

    dailyScores.push({
      date,
      completed: dayCompleted,
      missed: dayMissed,
      pending: dayPending,
    });
  }

  const eligibleActivities = totals.completed + totals.missed;

  const score =
    eligibleActivities === 0
      ? null
      : Math.round((totals.completed / eligibleActivities) * 100);

  return {
    score,
    completed: totals.completed,
    missed: totals.missed,
    pending: totals.pending,
    excluded: totals.excluded,
    eligibleActivities,
    byCategory,
    dailyScores,
    message:
      score === null
        ? "No completed or missed planned activities are available to score yet."
        : "Consistency score calculated successfully.",
  };
};

module.exports = calculateConsistency;
