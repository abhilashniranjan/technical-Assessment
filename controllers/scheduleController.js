const ScheduleMessage = require("../models/ScheduleMessage");

// POST /schedule-message
exports.createScheduleMessage = async (req, res) => {
  try {
    const { message, day, time } = req.body;
    if (!message || !day || !time) {
      return res.status(400).json({ error: "All fields required" });
    }

    const newMessage = await ScheduleMessage.create({ message, day, time });
    res.json({ success: true, data: newMessage });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};
