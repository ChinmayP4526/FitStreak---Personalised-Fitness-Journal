
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET;

const fetchUser = (req, res, next) => {

    // Get token from Authorization header
    const authHeader = req.header("Authorization");

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            error: "Please authenticate using a valid token"
        });
    }

    const token = authHeader.split(" ")[1];

    try {

        const data = jwt.verify(token, JWT_SECRET);

        req.user = data.user;

        next();

    } catch (error) {

        return res.status(401).json({
            success: false,
            error: "Invalid or expired authentication token"
        });

    }

};

module.exports = fetchUser;
