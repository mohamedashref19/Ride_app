const Ride = require("../models/Ride");

module.exports = (io) => {
  io.on("connection", (socket) => {
    console.log(`⚡ New user connected: ${socket.id}`);

    // 1. الانضمام للغرفة الخاصة (نقطة البداية)
    socket.on("join", (data) => {
      if (data && data.userId) {
        socket.join(data.userId);
        console.log(`User ${data.userId} joined their personal room.`);
      }
    });

    // The Bidding Cycle

    socket.on("request_ride", (data) => {
      //  { rideId, riderId, pickup, dropoff, nearbyDriverIds }
      console.log(`Ride requested: ${data.rideId}`);

      if (data.nearbyDriverIds && data.nearbyDriverIds.length > 0) {
        data.nearbyDriverIds.forEach((driverId) => {
          io.to(driverId).emit("new_ride_request", {
            rideId: data.rideId,
            riderId: data.riderId,
            pickup: data.pickup,
            dropoff: data.dropoff,
            distanceKm: data.distanceKm,
            estimatedPrice: data.estimatedPrice,
          });
        });
      }
    });

    socket.on("make_bid", async (data) => {
      // { rideId, driverId, riderId, bidPrice, driverDetails }
      try {
        const ride = await Ride.findById(data.rideId);

        if (!ride) {
          return socket.emit("error", { message: "The trip does not exist." });
        }

        const MIN_PRICE = Math.max(20, ride.estimatedPrice);

        if (data.bidPrice < MIN_PRICE) {
          return socket.emit("bid_rejected", {
            message: `Sorry, we cannot offer less than the minimum price (${MIN_PRICE} EGP)`,
          });
        }

        console.log(
          `Driver ${data.driverId} made a bid of ${data.bidPrice} for ride ${data.rideId}`,
        );

        io.to(data.riderId).emit("new_bid", {
          rideId: data.rideId,
          driverId: data.driverId,
          bidPrice: data.bidPrice,
          driverDetails: data.driverDetails,
        });
      } catch (error) {
        console.error("Error in make_bid:", error);
        socket.emit("error", {
          message: "An error occurred during the presentation.",
        });
      }
    });

    socket.on("accept_bid", async (data) => {
      // { rideId, driverId, acceptedPrice }
      console.log(
        `Rider accepted bid of ${data.acceptedPrice} from driver ${data.driverId}`,
      );

      try {
        const updatedRide = await Ride.findByIdAndUpdate(
          data.rideId,
          {
            driver: data.driverId,
            acceptedPrice: data.acceptedPrice,
            status: "accepted",
          },
          { returnDocument: "after" },
        );

        io.to(data.driverId).emit("bid_accepted", {
          ride: updatedRide,
          message:
            "Congratulations! Your bid was accepted. Please proceed to pickup.",
        });
      } catch (error) {
        console.error("Error accepting bid:", error);
        socket.emit("error", { message: "Failed to accept bid." });
      }
    });

    //(Live Tracking)

    socket.on("driver_location_update", (data) => {
      // { rideId, driverId, riderId, lat, lng, heading }

      if (data && data.riderId) {
        io.to(data.riderId).emit("live_location_update", {
          rideId: data.rideId,
          driverId: data.driverId,
          lat: data.lat,
          lng: data.lng,
          heading: data.heading || 0,
        });
      }
    });

    //(Ride Execution

    socket.on("driver_arrived", async (data) => {
      try {
        const updatedRide = await Ride.findByIdAndUpdate(
          data.rideId,
          { status: "driver_arrived" },
          { returnDocument: "after" },
        );

        if (updatedRide) {
          io.to(data.riderId).emit("driver_arrived_notification", {
            message: "The driver is waiting for you outside!",
            ride: updatedRide,
          });
        }
      } catch (error) {
        console.error("Error updating driver_arrived:", error);
      }
    });

    socket.on("start_ride", async (data) => {
      try {
        const updatedRide = await Ride.findByIdAndUpdate(
          data.rideId,
          { status: "in_progress" },
          { returnDocument: "after" },
        );

        if (updatedRide) {
          io.to(data.riderId).emit("ride_started_notification", {
            message: "Have a pleasant journey, fasten your seatbelt!",
            ride: updatedRide,
          });
        }
      } catch (error) {
        console.error("Error starting ride:", error);
      }
    });

    socket.on("end_ride", async (data) => {
      try {
        const updatedRide = await Ride.findByIdAndUpdate(
          data.rideId,
          { status: "completed" },
          { returnDocument: "after" },
        );

        if (updatedRide) {
          io.to(data.riderId).emit("ride_ended_notification", {
            message: "Thank God for your safety, please rate the driver.",
            finalPrice: updatedRide.acceptedPrice,
            ride: updatedRide,
          });

          socket.emit("ride_completed_success", { status: "success" });
        }
      } catch (error) {
        console.error("Error ending ride:", error);
      }
    });

    socket.on("disconnect", () => {
      console.log(`❌ User disconnected: ${socket.id}`);
    });
  });
};
