const Ride = require("../models/Ride");
const Driver = require("../models/Driver");
const Rider = require("../models/Rider");

exports.rateDriver = async (req, res) => {
  try {
    const { rideId, rating } = req.body;

    const ride = await Ride.findById(rideId);
    if (!ride)
      return res.status(404).json({ message: "The trip does not exist" });

    if (!ride.driver) {
      return res
        .status(400)
        .json({ message: "No driver has been assigned to this trip yet." });
    }

    if (ride.rider.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You are not authorized to perform this action on this ride",
      });
    }

    if (ride.driverRating !== null && ride.driverRating !== undefined) {
      return res
        .status(400)
        .json({ message: "You have already rated the driver for this trip." });
    }

    ride.driverRating = rating;
    await ride.save();

    const driver = await Driver.findById(ride.driver);
    if (!driver) {
      return res
        .status(404)
        .json({ message: "Driver not found in the system." });
    }

    const newCount = driver.ratingsCount + 1;
    const newAverage =
      (driver.rating * driver.ratingsCount + rating) / newCount;

    driver.rating = newAverage.toFixed(2);
    driver.ratingsCount = newCount;
    await driver.save();

    res.status(200).json({
      status: "success",
      message: "The driver was successfully assessed.",
      newRating: driver.rating,
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

exports.rateRider = async (req, res) => {
  try {
    const { rideId, rating } = req.body;

    const ride = await Ride.findById(rideId);
    if (!ride)
      return res.status(404).json({ message: "The trip does not exist" });

    if (!ride.driver) {
      return res
        .status(400)
        .json({ message: "No driver assigned to this trip yet." });
    }

    if (ride.driver.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You are not authorized to perform this action on this ride",
      });
    }

    if (ride.riderRating !== null && ride.riderRating !== undefined) {
      return res.status(400).json({
        message: "You have already rated the passenger for this trip.",
      });
    }

    ride.riderRating = rating;
    await ride.save();

    const rider = await Rider.findById(ride.rider);
    if (!rider) {
      return res
        .status(404)
        .json({ message: "Passenger not found in the system." });
    }

    const newCount = rider.ratingsCount + 1;
    const newAverage = (rider.rating * rider.ratingsCount + rating) / newCount;

    rider.rating = newAverage.toFixed(2);
    rider.ratingsCount = newCount;
    await rider.save();

    res.status(200).json({
      status: "success",
      message: "Passenger rating updated",
      newRating: rider.rating,
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

exports.cancelRide = async (req, res) => {
  try {
    const { rideId, cancelReason } = req.body;
    const userId = req.user._id.toString();
    const userRole = req.user.role;
    const ride = await Ride.findById(rideId);
    if (!ride)
      return res.status(404).json({ message: "The trip does not exist" });

    // 1️⃣ حالة الإلغاء بواسطة الراكب
    if (userRole === "rider") {
      if (ride.rider.toString() !== userId) {
        return res.status(403).json({ message: "You are not authorized." });
      }

      if (ride.status === "accepted" || ride.status === "driver_arrived") {
        const timeElapsedInMinutes =
          (new Date() - ride.updatedAt) / (1000 * 60);

        if (timeElapsedInMinutes > 1) {
          // تطبيق غرامة على الراكب
          const penaltyRating = 1;
          const rider = await Rider.findById(ride.rider);

          if (rider) {
            const newCount = rider.ratingsCount + 1;
            const newAverage =
              (rider.rating * rider.ratingsCount + penaltyRating) / newCount;
            rider.rating = newAverage.toFixed(2);
            rider.ratingsCount = newCount;
            await rider.save();
          }

          ride.riderRating = penaltyRating; // تسجيل العقوبة
        }
      }
    }

    // 2️⃣ حالة الإلغاء بواسطة السائق
    else if (userRole === "driver") {
      // التأكد أن هذا السائق هو من وافق على الرحلة
      if (ride.driver && ride.driver.toString() !== userId) {
        return res.status(403).json({ message: "You are not authorized." });
      }

      if (ride.status === "accepted" || ride.status === "driver_arrived") {
        const timeElapsedInMinutes =
          (new Date() - ride.updatedAt) / (1000 * 60);

        if (timeElapsedInMinutes > 1) {
          // تطبيق غرامة على السائق لانسحابه بعد مرور فترة السماح
          const penaltyRating = 1;
          const driver = await Driver.findById(ride.driver);

          if (driver) {
            const newCount = driver.ratingsCount + 1;
            const newAverage =
              (driver.rating * driver.ratingsCount + penaltyRating) / newCount;
            driver.rating = newAverage.toFixed(2);
            driver.ratingsCount = newCount;
            await driver.save();
          }

          ride.driverRating = penaltyRating; // تسجيل العقوبة
        }
      }
    }

    // 3️⃣ تحديث حالة الرحلة للجميع
    ride.status = "cancelled";
    ride.cancelReason = cancelReason;

    // إضافة حقل جديد يعرفنا مين اللي لغى الرحلة (عشان تحليلات الداتابيز مستقبلاً)
    ride.cancelledBy = userRole;

    await ride.save();

    res.status(200).json({
      status: "success",
      message: `The trip was cancelled by the ${userRole}. Reason: ${cancelReason || "None"}`,
      ride,
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};
