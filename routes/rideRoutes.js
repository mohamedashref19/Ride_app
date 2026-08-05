const express = require("express");
const rideController = require("../controllers/rideController");
const authMiddleware = require("../middlewares/authMiddleware");
const ratingController = require("../controllers/ratingController");

const router = express.Router();

router.use(authMiddleware.protect);
router.post(
  "/cancel",
  authMiddleware.restrictTo("rider", "driver"),
  ratingController.cancelRide,
);

router.use(authMiddleware.restrictTo("rider"));

router.post("/estimate", rideController.estimateRide);
router.post("/request", rideController.requestRide);

router.post("/rate-driver", ratingController.rateDriver);

module.exports = router;
