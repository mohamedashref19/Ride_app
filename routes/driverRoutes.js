const express = require("express");
const driverAuth = require("../controllers/driverAuth");
const driverController = require("../controllers/driverController");
const ratingController = require("../controllers/ratingController");
const authMiddleware = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/register", driverAuth.registerDriver);
router.post("/login", driverAuth.loginDriver);

router.use(authMiddleware.protect);

router.get("/logout", authMiddleware.logout);

router.get(
  "/nearby",
  authMiddleware.restrictTo("rider"),
  driverController.getNearbyDrivers,
);
router.use(authMiddleware.restrictTo("driver"));

router.patch("/status", driverController.updateStatus);
router.patch("/location", driverController.updateLocation);

router.post("/rate-rider", ratingController.rateRider);

module.exports = router;
