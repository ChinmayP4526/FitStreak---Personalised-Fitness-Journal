
const Habit = require("../models/Habit");
const DailyLog = require("../models/DailyLog");

// Validate YYYY-MM-DD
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


// CREATE HABIT
exports.createHabit = async (req, res) => {

    try {

        const {
            title,
            category,
            description,
            frequency,
            scheduledDays,
            startDate,
            endDate
        } = req.body;

        if (!title || title.trim().length < 2) {
            return res.status(400).json({
                success: false,
                error: "Habit title must contain at least 2 characters"
            });
        }

        if (!startDate || !isValidDate(startDate)) {
            return res.status(400).json({
                success: false,
                error: "Enter a valid start date"
            });
        }

        if (endDate && !isValidDate(endDate)) {
            return res.status(400).json({
                success: false,
                error: "Enter a valid end date"
            });
        }

        if (endDate && endDate < startDate) {
            return res.status(400).json({
                success: false,
                error: "End date cannot be before start date"
            });
        }

        const habitFrequency = frequency || "daily";

        if (!["daily", "weekly"].includes(habitFrequency)) {
            return res.status(400).json({
                success: false,
                error: "Frequency must be daily or weekly"
            });
        }

        const days = scheduledDays || [];

        if (!Array.isArray(days)) {
            return res.status(400).json({
                success: false,
                error: "Scheduled days must be an array"
            });
        }

        if (
            days.some(day =>
                !Number.isInteger(day) || day < 0 || day > 6
            ) ||
            new Set(days).size !== days.length
        ) {
            return res.status(400).json({
                success: false,
                error: "Scheduled days must contain unique values from 0 to 6"
            });
        }

        if (habitFrequency === "weekly" && days.length === 0) {
            return res.status(400).json({
                success: false,
                error: "Select at least one day for a weekly habit"
            });
        }

        const habit = await Habit.create({

            userId: req.user.id,

            title: title.trim(),

            category: category || "Other",

            description: description || "",

            frequency: habitFrequency,

            scheduledDays: habitFrequency === "daily" ? [] : days,

            startDate,

            endDate: endDate || null

        });

        return res.status(201).json({
            success: true,
            message: "Habit created successfully",
            habit
        });

    } catch (error) {

        console.error("Create Habit Error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to create habit"
        });

    }

};


// GET ALL HABITS
exports.getHabits = async (req, res) => {

    try {

        const { active } = req.query;

        const filter = {
            userId: req.user.id
        };

        if (active === "true") {
            filter.active = true;
        } else if (active === "false") {
            filter.active = false;
        }

        const habits = await Habit.find(filter)
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            totalHabits: habits.length,
            habits
        });

    } catch (error) {

        console.error("Get Habits Error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to fetch habits"
        });

    }

};


// UPDATE HABIT
exports.updateHabit = async (req, res) => {

    try {

        const {
            title,
            category,
            description,
            frequency,
            scheduledDays,
            startDate,
            endDate
        } = req.body;

        const habit = await Habit.findOne({
            _id: req.params.id,
            userId: req.user.id
        });

        if (!habit) {
            return res.status(404).json({
                success: false,
                error: "Habit not found"
            });
        }

        if (title !== undefined) {

            if (typeof title !== "string" || title.trim().length < 2) {
                return res.status(400).json({
                    success: false,
                    error: "Habit title must contain at least 2 characters"
                });
            }

            habit.title = title.trim();
        }

        if (category !== undefined) {
            habit.category = category;
        }

        if (description !== undefined) {
            habit.description = description;
        }

        if (frequency !== undefined) {

            if (!["daily", "weekly"].includes(frequency)) {
                return res.status(400).json({
                    success: false,
                    error: "Invalid frequency"
                });
            }

            habit.frequency = frequency;
        }

        if (scheduledDays !== undefined) {

            if (
                !Array.isArray(scheduledDays) ||
                scheduledDays.some(day =>
                    !Number.isInteger(day) || day < 0 || day > 6
                ) ||
                new Set(scheduledDays).size !== scheduledDays.length
            ) {
                return res.status(400).json({
                    success: false,
                    error: "Invalid scheduled days"
                });
            }

            habit.scheduledDays = scheduledDays;
        }

        if (startDate !== undefined) {

            if (!isValidDate(startDate)) {
                return res.status(400).json({
                    success: false,
                    error: "Invalid start date"
                });
            }

            habit.startDate = startDate;
        }

        if (endDate !== undefined) {

            if (endDate !== null && !isValidDate(endDate)) {
                return res.status(400).json({
                    success: false,
                    error: "Invalid end date"
                });
            }

            habit.endDate = endDate;
        }

        if (
            habit.endDate &&
            habit.endDate < habit.startDate
        ) {
            return res.status(400).json({
                success: false,
                error: "End date cannot be before start date"
            });
        }

        if (
            habit.frequency === "weekly" &&
            habit.scheduledDays.length === 0
        ) {
            return res.status(400).json({
                success: false,
                error: "Weekly habits require at least one scheduled day"
            });
        }

        if (habit.frequency === "daily") {
            habit.scheduledDays = [];
        }

        habit.updatedAt = new Date();

        await habit.save();

        return res.status(200).json({
            success: true,
            message: "Habit updated successfully",
            habit
        });

    } catch (error) {

        console.error("Update Habit Error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to update habit"
        });

    }

};


// ARCHIVE / RESTORE HABIT
exports.toggleHabitStatus = async (req, res) => {

    try {

        const habit = await Habit.findOne({
            _id: req.params.id,
            userId: req.user.id
        });

        if (!habit) {
            return res.status(404).json({
                success: false,
                error: "Habit not found"
            });
        }

        habit.active = !habit.active;
        habit.updatedAt = new Date();

        await habit.save();

        return res.status(200).json({
            success: true,
            message: habit.active
                ? "Habit restored successfully"
                : "Habit archived successfully",
            habit
        });

    } catch (error) {

        console.error("Toggle Habit Error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to change habit status"
        });

    }

};


// DELETE HABIT PERMANENTLY
exports.deleteHabit = async (req, res) => {

    try {

        const habit = await Habit.findOneAndDelete({
            _id: req.params.id,
            userId: req.user.id
        });

        if (!habit) {
            return res.status(404).json({
                success: false,
                error: "Habit not found"
            });
        }

        // Historical DailyLog records are intentionally retained.

        return res.status(200).json({
            success: true,
            message: "Habit deleted successfully"
        });

    } catch (error) {

        console.error("Delete Habit Error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to delete habit"
        });

    }

};

// MARK HABIT COMPLETED / NOT COMPLETED
exports.markHabitCompletion = async (req, res) => {

    try {

        const { date, completed, notes = "" } = req.body;

        const userId = req.user.id;
        const habitId = req.params.id;

        if (!date || !isValidDate(date)) {
            return res.status(400).json({
                success: false,
                error: "Enter a valid date"
            });
        }

        if (typeof completed !== "boolean") {
            return res.status(400).json({
                success: false,
                error: "Completion status must be true or false"
            });
        }

        if (typeof notes !== "string") {
            return res.status(400).json({
                success: false,
                error: "Notes must be text"
            });
        }

        const habit = await Habit.findOne({
            _id: habitId,
            userId
        });

        if (!habit) {
            return res.status(404).json({
                success: false,
                error: "Habit not found"
            });
        }

        if (!habit.active) {
            return res.status(400).json({
                success: false,
                error: "Archived habits cannot be completed"
            });
        }

        // Check whether habit was scheduled on this date
        const dayOfWeek = new Date(
            `${date}T00:00:00Z`
        ).getUTCDay();

        const isScheduled =
            date >= habit.startDate &&
            (!habit.endDate || date <= habit.endDate) &&
            (
                habit.frequency === "daily" ||
                habit.scheduledDays.includes(dayOfWeek)
            );

        if (!isScheduled) {
            return res.status(400).json({
                success: false,
                error: "This habit was not scheduled for the selected date"
            });
        }

        let dailyLog = await DailyLog.findOne({
            userId,
            date
        });

        if (!dailyLog) {

            dailyLog = new DailyLog({
                userId,
                date
            });

        }

        const existingIndex =
            dailyLog.habitCompletions.findIndex(
                item => item.habitId.toString() === habitId
            );

        const completionData = {
            habitId,
            completed,
            completedAt: completed ? new Date() : null,
            notes
        };

        if (existingIndex !== -1) {

            dailyLog.habitCompletions[existingIndex] =
                completionData;

        } else {

            dailyLog.habitCompletions.push(completionData);

        }

        dailyLog.updatedAt = new Date();

        await dailyLog.save();

        return res.status(200).json({
            success: true,
            message: completed
                ? "Habit marked as completed"
                : "Habit marked as incomplete",
            completion: completionData
        });

    } catch (error) {

        console.error("Habit Completion Error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to update habit completion"
        });

    }

};
