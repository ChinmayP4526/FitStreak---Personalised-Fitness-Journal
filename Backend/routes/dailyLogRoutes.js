
const express = require("express");

const router = express.Router();

const fetchUser = require("../middleware/fetchUser");

const {
    saveDailyLog,
    getDailyLog,
    getMonthlyLogs
} = require("../controllers/dailyLogController");


// Save or update daily activity
router.post("/", fetchUser, saveDailyLog);


// Get monthly records
router.get("/month/:year/:month", fetchUser, getMonthlyLogs);


// Get particular day's record
router.get("/:date", fetchUser, getDailyLog);


module.exports = router;
