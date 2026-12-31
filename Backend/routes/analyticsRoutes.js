
const express = require("express");
const router = express.Router();

const fetchUser = require("../middleware/fetchUser");

const {
  getMonthlyConsistency,
  getMonthlyDashboard,
} = require("../controllers/analyticsController");

// GET /api/analytics/consistency/:year/:month
router.get(
  "/consistency/:year/:month",
  fetchUser,
  getMonthlyConsistency
);
// GET /api/analytics/dashboard/:year/:month
router.get(
  "/dashboard/:year/:month",
  fetchUser,
  getMonthlyDashboard
);

module.exports = router;
