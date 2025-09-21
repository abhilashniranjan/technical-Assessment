const express = require("express");
const router = express.Router();
const scheduleController = require("../controllers/scheduleController");

// POST /schedule-message
router.post("/schedule-message", scheduleController.createScheduleMessage);

module.exports = router;
