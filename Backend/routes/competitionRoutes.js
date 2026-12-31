
const express = require("express");
const router = express.Router();

const fetchUser = require("../middleware/fetchUser");

const {
  getMonthlyCompetition,
} = require("../controllers/competitionController");

// GET /api/competition/monthly/:year/:month
router.get(
  "/monthly/:year/:month",
  fetchUser,
  getMonthlyCompetition
);

module.exports = router;
