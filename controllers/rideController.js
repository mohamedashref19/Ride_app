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

  // إعدادات التسعير
  const baseFare = 10.0; // فتحة العداد
  const perKmRate = 5.0; // سعر الكيلومتر
  const minFare = 20.0; // 👈 الحد الأدنى لتكلفة أي رحلة

  let calculatedPrice = baseFare + distanceKm * perKmRate;

  // 👈 تطبيق الحد الأدنى (لو السعر المحسوب أقل من 20، هيرجع 20)
  let estimatedPrice = Math.max(minFare, calculatedPrice);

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
  // 🛡️ شلنا الـ estimatedPrice و distanceKm من الـ body عشان هنحسبهم في الباك إند للأمان
  const { pickup, dropoff } = req.body;

  if (
    !pickup ||
    !dropoff ||
    !pickup.lat ||
    !pickup.lng ||
    !dropoff.lat ||
    !dropoff.lng
  ) {
    return next(
      new AppError(
        "Please provide valid pickup and dropoff objects with coordinates.",
        400,
      ),
    );
  }

  // 1. إعادة حساب المسافة والسعر في السيرفر (Secure Calculation)
  const distanceKm = calculateDistance(
    pickup.lat,
    pickup.lng,
    dropoff.lat,
    dropoff.lng,
  );

  const baseFare = 10.0;
  const perKmRate = 5.0;
  const minFare = 20.0;

  let calculatedPrice = baseFare + distanceKm * perKmRate;
  let estimatedPrice = Math.max(minFare, calculatedPrice);

  const roundedDistance = Math.round(distanceKm * 100) / 100;
  const roundedPrice = Math.round(estimatedPrice * 100) / 100;

  // 2. إنشاء الرحلة بالبيانات الموثوقة من السيرفر
  const newRide = await Ride.create({
    rider: req.user._id, // id ولا _id
    pickup,
    dropoff,
    estimatedPrice: roundedPrice,
    distanceKm: roundedDistance,
  });

  res.status(201).json({
    status: "success",
    data: {
      ride: newRide,
    },
  });
});
