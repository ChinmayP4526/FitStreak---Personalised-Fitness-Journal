
const User = require("../models/User");

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const { validationResult } = require("express-validator");

const JWT_SECRET = process.env.JWT_SECRET;

// Generate JWT
const generateToken = (userId) => {

    return jwt.sign(
        {
            user: {
                id: userId
            }
        },
        JWT_SECRET,
        {
            expiresIn: "7d"
        }
    );

};


// SIGNUP
exports.createUser = async (req, res) => {

    let success = false;

    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success,
            error: errors.array()
        });
    }

    try {

        const { name, email, password } = req.body;

        // Check existing user
        let user = await User.findOne({ email });

        if (user) {
            return res.status(409).json({
                success,
                error: "An account with this email already exists"
            });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);

        const secPass = await bcrypt.hash(password, salt);

        // Create user
        user = await User.create({
            name,
            email,
            password: secPass
        });

        // Generate token
        const authToken = generateToken(user.id);

        success = true;

        return res.status(201).json({
            success,
            authToken,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                profilePhoto: user.profilePhoto
            }
        });

    } catch (error) {

        console.error("Signup Error:", error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                error: "Email already registered"
            });
        }

        return res.status(500).json({
            success: false,
            error: "Internal Server Error"
        });

    }

};


// LOGIN
exports.loginUser = async (req, res) => {

    let success = false;

    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success,
            error: errors.array()
        });
    }

    try {

        const { email, password } = req.body;

        // Find user
        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (!user) {
            return res.status(401).json({
                success,
                error: "Invalid email or password"
            });
        }

        // Compare password
        const comparePass = await bcrypt.compare(
            password,
            user.password
        );

        if (!comparePass) {
            return res.status(401).json({
                success,
                error: "Invalid email or password"
            });
        }

        // Generate token
        const authToken = generateToken(user.id);

        success = true;

        return res.status(200).json({
            success,
            authToken,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                profilePhoto: user.profilePhoto
            }
        });

    } catch (error) {

        console.error("Login Error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Internal Server Error"
        });

    }

};


// GET LOGGED-IN USER
exports.getUser = async (req, res) => {

    try {

        const userId = req.user.id;

        const user = await User.findById(userId)
            .select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                error: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            user
        });

    } catch (error) {

        console.error("Get User Error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Internal Server Error"
        });

    }

};


// UPDATE GYM SCHEDULE
exports.updateGymSchedule = async (req, res) => {

    try {

        const { days } = req.body;

        if (!Array.isArray(days)) {
            return res.status(400).json({
                success: false,
                error: "Gym days must be an array"
            });
        }

        if (
            days.some(day =>
                !Number.isInteger(day) ||
                day < 0 ||
                day > 6
            ) ||
            new Set(days).size !== days.length
        ) {
            return res.status(400).json({
                success: false,
                error: "Gym days must contain unique values from 0 to 6"
            });
        }

        const user = await User.findByIdAndUpdate(
            req.user.id,
            {
                $set: {
                    "gymSchedule.days": days
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                error: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Gym schedule updated successfully",
            gymSchedule: user.gymSchedule
        });

    } catch (error) {

        console.error("Gym Schedule Error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to update gym schedule"
        });

    }

};

