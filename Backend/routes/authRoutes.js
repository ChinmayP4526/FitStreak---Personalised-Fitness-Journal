
const express = require("express");

const router = express.Router();

const { body } = require("express-validator");

const fetchUser = require("../middleware/fetchUser");


const {
    createUser,
    loginUser,
    getUser,
    updateGymSchedule
} = require("../controllers/authController");
// SIGNUP
router.post(
    "/signup",

    [
        body("name")
            .trim()
            .isLength({ min: 3 })
            .withMessage("Name must be at least 3 characters long"),

        body("email")
            .trim()
            .isEmail()
            .withMessage("Enter a valid email address"),

        body("password")
            .isLength({ min: 8 })
            .withMessage("Password must be at least 8 characters long")
    ],

    createUser
);


// LOGIN
router.post(
    "/login",

    [
        body("email")
            .trim()
            .isEmail()
            .withMessage("Enter a valid email address"),

        body("password")
            .notEmpty()
            .withMessage("Password cannot be empty")
    ],

    loginUser
);


// GET LOGGED-IN USER DETAILS
router.get(
    "/me",
    fetchUser,
    getUser
);


router.put(
    "/gym-schedule",
    fetchUser,
    updateGymSchedule
);


module.exports = router;
