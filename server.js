const express = require("express");
const mongoose = require("mongoose");
const os = require("os");
const cron = require("node-cron");

const uploadRoutes = require("./routes/uploadRoutes");
const policyRoutes = require("./routes/policyRoutes");
const scheduleRoutes = require("./routes/scheduleRoutes");
const ScheduleMessage = require("./models/ScheduleMessage"); // Mongo model

const app = express();
app.use(express.json());

const PORT = 3000;
const MONGO_URI = "mongodb://localhost:27017/assessment_db";

// ===== MongoDB Connection =====
mongoose
  .connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log("MongoDB connected"))
  .catch((err) => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });

// ===== Routes =====
app.use(uploadRoutes);
app.use(policyRoutes);
app.use(scheduleRoutes);

// ===== Health Check =====
app.get("/health", (req, res) => {
  res.json({ success: true, message: "Server is healthy" });
});

// ===== CPU Monitoring =====
const CPU_THRESHOLD = 70;

function cpuAverage() {
  const cpus = os.cpus();
  let idle = 0,
    total = 0;
  for (const cpu of cpus) {
    for (const t in cpu.times) total += cpu.times[t];
    idle += cpu.times.idle;
  }
  return { idle: idle / cpus.length, total: total / cpus.length };
}

let startMeasure = cpuAverage();

setInterval(() => {
  const endMeasure = cpuAverage();
  const idleDiff = endMeasure.idle - startMeasure.idle;
  const totalDiff = endMeasure.total - startMeasure.total;
  const usage = 100 - Math.floor((100 * idleDiff) / totalDiff);
  startMeasure = endMeasure;

  if (usage >= CPU_THRESHOLD) {
    console.warn(
      `CPU usage ${usage}% >= ${CPU_THRESHOLD}%. Exiting process gracefully.`
    );

    // Close MongoDB connection gracefully
    mongoose.connection
      .close()
      .then(() => {
        console.log("MongoDB connection closed");
        process.exit(1);
      })
      .catch((err) => {
        console.error("Error closing MongoDB connection:", err);
        process.exit(1);
      });
  }
}, 5000);

// Optional: API endpoint to check current CPU usage
app.get("/cpu", (req, res) => {
  const endMeasure = cpuAverage();
  const idleDiff = endMeasure.idle - startMeasure.idle;
  const totalDiff = endMeasure.total - startMeasure.total;
  const usage = 100 - Math.floor((100 * idleDiff) / totalDiff);

  if (usage >= CPU_THRESHOLD) {
    return res.status(503).json({
      success: false,
      message: `CPU usage is high: ${usage}% >= ${CPU_THRESHOLD}%. Please try again later.`,
    });
  }

  res.json({ success: true, cpuUsage: usage });
});

// ===== Scheduled Messages Cron (every minute) =====
cron.schedule("* * * * *", async () => {
  try {
    const now = new Date();
    const currentDay = now.toLocaleString("en-US", { weekday: "long" });
    const currentTime = now.toTimeString().slice(0, 5); // HH:MM

    const messages = await ScheduleMessage.find({
      day: currentDay,
      time: currentTime,
      sent: false,
    });

    for (const msg of messages) {
      console.log("Scheduled Message:", msg.message);
      msg.sent = true;
      await msg.save();
    }
  } catch (err) {
    console.error("Cron job error:", err);
  }
});

// ===== Start Server =====
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
