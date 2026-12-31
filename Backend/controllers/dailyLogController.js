
const DailyLog = require("../models/DailyLog");

// Validate YYYY-MM-DD and ensure it is a real calendar date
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


// SAVE OR UPDATE DAILY LOG
exports.saveDailyLog = async (req, res) => {

    try {

        const userId = req.user.id;

        const {
            date,
            gym,
            walking,
            nutrition
        } = req.body;

        if (!date || !isValidDate(date)) {
            return res.status(400).json({
                success: false,
                error: "Enter a valid date in YYYY-MM-DD format"
            });
        }

        const updateData = {};

        if (gym !== undefined) {
            updateData.gym = gym;
        }

        if (walking !== undefined) {
            updateData.walking = walking;
        }

        if (nutrition !== undefined) {
            updateData.nutrition = nutrition;
        }

        updateData.updatedAt = new Date();

        const dailyLog = await DailyLog.findOneAndUpdate(

            {
                userId,
                date
            },

            {
                $set: updateData,
                $setOnInsert: {
                    userId,
                    date
                }
            },

            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }

        );

        return res.status(200).json({
            success: true,
            message: "Daily activity saved successfully",
            dailyLog
        });

    } catch (error) {

        console.error("Save Daily Log Error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to save daily activity"
        });

    }

};


// GET PARTICULAR DAY
exports.getDailyLog = async (req, res) => {

    try {

        const userId = req.user.id;
        const { date } = req.params;

        if (!isValidDate(date)) {
            return res.status(400).json({
                success: false,
                error: "Invalid date format"
            });
        }

        const dailyLog = await DailyLog.findOne({
            userId,
            date
        });

        return res.status(200).json({
            success: true,
            dailyLog
        });

    } catch (error) {

        console.error("Get Daily Log Error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to fetch daily activity"
        });

    }

};


// GET MONTHLY DAILY LOGS
exports.getMonthlyLogs = async (req, res) => {

    try {

        const userId = req.user.id;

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
                error: "Invalid year or month"
            });
        }

        const startDate =
            `${year}-${String(month).padStart(2, "0")}-01`;

        const nextMonth = month === 12
            ? `${year + 1}-01-01`
            : `${year}-${String(month + 1).padStart(2, "0")}-01`;

        const dailyLogs = await DailyLog.find({

            userId,

            date: {
                $gte: startDate,
                $lt: nextMonth
            }

        }).sort({ date: 1 });

        return res.status(200).json({
            success: true,
            year,
            month,
            totalRecords: dailyLogs.length,
            dailyLogs
        });

    } catch (error) {

        console.error("Monthly Logs Error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to fetch monthly records"
        });

    }

};
