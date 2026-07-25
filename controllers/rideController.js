const Ride = require("../models/Ride");
const CatchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");

// (Haversine Formula)
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // نصف قطر الأرض بالكيلومتر
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

exports.estimateRide = CatchAsync(async (req, res, next) => {
  const { pickupLat, pickupLng, dropoffLat, dropoffLng } = req.body;

  if (!pickupLat || !pickupLng || !dropoffLat || !dropoffLng) {
    return next(
      new AppError("Please provide pickup and dropoff coordinates.", 400),
    );
  }

  const distanceKm = calculateDistance(
    pickupLat,
    pickupLng,
    dropoffLat,
    dropoffLng,
  );
  // Default pricing: 10 pounds starting meter + 5 pounds per kilometer (you can adjust it later)

  const baseFare = 10.0;
  const perKmRate = 5.0;
  let estimatedPrice = baseFare + distanceKm * perKmRate;

  const roundedDistance = Math.round(distanceKm * 100) / 100;
  const roundedPrice = Math.round(estimatedPrice * 100) / 100;

  res.status(200).json({
    status: "success",
    data: {
      distanceKm: roundedDistance,
      estimatedPrice: roundedPrice,
    },
  });
});

exports.requestRide = CatchAsync(async (req, res, next) => {
  const { pickup, dropoff, estimatedPrice, distanceKm } = req.body;

  if (!pickup || !dropoff || !estimatedPrice) {
    return next(
      new AppError("Please provide pickup, dropoff, and estimatedPrice.", 400),
    );
  }

  const newRide = await Ride.create({
    rider: req.user.id,
    pickup,
    dropoff,
    estimatedPrice,
    distanceKm,
  });

  res.status(201).json({
    status: "success",
    data: {
      ride: newRide,
    },
  });
});
