
const mongoose = require("mongoose");

const connectToMongo = async () => {
    try {
        const mongoURI = process.env.MONGO_URI;

        if (!mongoURI) {
            throw new Error("MONGO_URI is missing in environment variables");
        }

        await mongoose.connect(mongoURI);

        console.log("MongoDB Connected Successfully");
        console.log("Host:", mongoose.connection.host, "| DB:", mongoose.connection.name);

    } catch (error) {
        console.error("MongoDB Connection Failed:", error.message);
        process.exit(1);
    }
};

module.exports = connectToMongo;
