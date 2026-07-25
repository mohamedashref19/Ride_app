const express = require("express");
const rideController = require("../controllers/rideController");
const authMiddleware = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(authMiddleware.protect);

router.use(authMiddleware.restrictTo("rider"));

router.post("/estimate", rideController.estimateRide);
router.post("/request", rideController.requestRide);

module.exports = router;
