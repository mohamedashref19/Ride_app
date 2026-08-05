const mongoose = require("mongoose");

const riderSchema = new mongoose.Schema(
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

module.exports = mongoose.model("Rider", riderSchema);
