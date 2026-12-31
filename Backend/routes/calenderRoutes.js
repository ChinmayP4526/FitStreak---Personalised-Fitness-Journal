
const express = require("express");

const router = express.Router();

const fetchUser = require("../middleware/fetchUser");

const {
    getMonthlyCalendar
} = require("../controllers/calendarController");


// Fetch complete monthly calendar
router.get(
    "/month/:year/:month",
    fetchUser,
    getMonthlyCalendar
);

module.exports = router;
