
const express = require("express");

const router = express.Router();

const fetchUser = require("../middleware/fetchUser");

const {
    createHabit,
    getHabits,
    updateHabit,
    toggleHabitStatus,
    deleteHabit,
    markHabitCompletion
} = require("../controllers/habitController");


// Create a habit
router.post("/", fetchUser, createHabit);


// Get all habits
router.get("/", fetchUser, getHabits);


// Update habit details
router.put("/:id", fetchUser, updateHabit);


// Archive or restore habit
router.patch("/:id/status", fetchUser, toggleHabitStatus);


// Mark habit completed or incomplete
router.put("/:id/completion", fetchUser, markHabitCompletion);


// Permanently delete habit
router.delete("/:id", fetchUser, deleteHabit);


module.exports = router;
