
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectToMongo = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const dailyLogRoutes = require("./routes/dailyLogRoutes");
const habitRoutes = require("./routes/habitRoutes");
const calendarRoutes = require("./routes/calenderRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const competitionRoutes = require("./routes/competitionRoutes");


const app = express();


// Middleware
app.use(cors());

app.use(express.json());


// Default route
app.get("/", (req, res) => {

    res.status(200).json({
        success: true,
        message: "Welcome to FitStreak API!"
    });

});


app.use("/api/auth", authRoutes);
app.use("/api/daily-logs", dailyLogRoutes);
app.use("/api/habits", habitRoutes);
app.use("/api/calendar", calendarRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/competition", competitionRoutes);

// Start server after database connection
const PORT = process.env.PORT || 5000;

const startServer = async () => {

    try {

        await connectToMongo();

        app.listen(PORT, () => {

            console.log(
                `FitStreak server running at http://localhost:${PORT}`
            );

        });

    } catch (error) {

        console.error("Server startup failed:", error.message);

        process.exit(1);

    }

};

startServer();
