const mongoose = require("mongoose");

const ScheduleMessageSchema = new mongoose.Schema({
  message: { type: String, required: true },
  day: { type: String, required: true }, // Monday, Tuesday, etc.
  time: { type: String, required: true }, // HH:MM (24h)
  sent: { type: Boolean, default: false },
});

module.exports = mongoose.model("ScheduleMessage", ScheduleMessageSchema);
