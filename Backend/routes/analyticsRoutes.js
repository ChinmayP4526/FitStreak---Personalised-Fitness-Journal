
const express = require("express");
const router = express.Router();

const fetchUser = require("../middleware/fetchUser");

const {
  getMonthlyConsistency,
} = require("../controllers/analyticsController");

// GET /api/analytics/consistency/:year/:month
router.get(
  "/consistency/:year/:month",
  fetchUser,
  getMonthlyConsistency
);

module.exports = router;
