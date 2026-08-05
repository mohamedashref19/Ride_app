// models/Ride.js
const mongoose = require("mongoose");

const rideSchema = new mongoose.Schema(
  {
    rider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Rider",
      required: true,
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Driver",
      default: null,
    },
    pickup: {
      address: { type: String },
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    dropoff: {
      address: { type: String },
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    estimatedPrice: { type: Number, required: true },
    acceptedPrice: { type: Number, default: null },
    distanceKm: { type: Number },
    status: {
      type: String,
      enum: [
        "requested",
        "accepted",
        "driver_arrived",
        "in_progress",
        "completed",
        "cancelled",
      ],
      default: "requested",
    },
    driverRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    riderRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    cancelReason: { type: String, default: null },
    cancelledBy: {
      type: String,
      enum: ["rider", "driver"],
      default: null,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Ride", rideSchema);
