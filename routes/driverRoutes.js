const express = require("express");
const driverAuth = require("../controllers/driverAuth");
const driverController = require("../controllers/driverController");
const authMiddleware = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/register", driverAuth.registerDriver);
router.post("/login", driverAuth.loginDriver);

router.use(authMiddleware.protect);

router.get("/nearby", driverController.getNearbyDrivers);
router.use(authMiddleware.restrictTo("driver"));

router.patch("/status", driverController.updateStatus);
router.patch("/location", driverController.updateLocation);

module.exports = router;
