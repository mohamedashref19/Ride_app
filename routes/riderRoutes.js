const express = require("express");
const riderAuth = require("../controllers/riderAuth");
const authMiddleware = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/register", riderAuth.registerRider);
router.post("/login", riderAuth.loginRider);

router.use(authMiddleware.protect);
router.get("/logout", authMiddleware.logout);

// router.get('/my-profile', riderController.getProfile);

module.exports = router;
