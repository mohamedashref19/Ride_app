const express = require("express");
const driverAuth = require("../controllers/driverAuth");
const authMiddleware = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/register", driverAuth.registerDriver);
router.post("/login", driverAuth.loginDriver);
router.get("/logout", authMiddleware.logout);

router.use(authMiddleware.protect);

// router.patch('/update-location', authMiddleware.restrictTo('driver'), driverController.updateLocation);

module.exports = router;
