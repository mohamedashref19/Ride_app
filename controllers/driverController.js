const Driver = require("../models/Driver");
const CatchAsync = require("../utils/CatchAsync");

//isOnline
exports.updateStatus = CatchAsync(async (req, res, next) => {
  const { isOnline } = req.body;

  const driver = await Driver.findByIdAndUpdate(
    req.user.id,
    { isOnline },
    { returnDocument: "after", runValidators: true },
  );

  res.status(200).json({
    success: true,
    isOnline: driver.isOnline,
  });
});

//Location
exports.updateLocation = CatchAsync(async (req, res, next) => {
  const { lat, lng } = req.body;

  await Driver.findByIdAndUpdate(
    req.user.id,
    {
      location: {
        type: "Point",
        coordinates: [lng, lat],
      },
    },
    { returnDocument: "after", runValidators: true },
  );

  res.status(200).json({
    success: true,
    message: "location has been successfully updated",
  });
});

exports.getNearbyDrivers = CatchAsync(async (req, res, next) => {
  const { lat, lng, distance = 5 } = req.query;

  if (!lat || !lng) {
    return next(
      new AppError("Please provide latitude and longitude (lat, lng).", 400),
    );
  }

  const radiusInMeters = distance * 1000;

  const drivers = await Driver.find({
    isOnline: true,
    location: {
      $near: {
        $geometry: {
          type: "Point",
          coordinates: [parseFloat(lng), parseFloat(lat)],
        },
        $maxDistance: radiusInMeters,
      },
    },
  });

  res.status(200).json({
    status: "success",
    results: drivers.length,
    data: {
      drivers,
    },
  });
});
