const mongoose = require("mongoose");

const driverSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    phone: { type: String, required: true, unique: true },
    password: { type: String, required: true, select: false },
    fcmToken: { type: String, default: null },
    isOnline: { type: Boolean, default: false },
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], default: [0, 0] },
    },
    carDetails: {
      make: String,
      model: String,
      plateNumber: String,
    },
    // averageRating: { type: Number, default: 5.0 },
    rating: {
      type: Number,
      default: 4.5,
    },
    ratingsCount: {
      type: Number,
      default: 1,
    },
  },
  { timestamps: true },
);

driverSchema.index({ location: "2dsphere" });

module.exports = mongoose.model("Driver", driverSchema);
