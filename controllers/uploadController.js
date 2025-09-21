const { Worker } = require("worker_threads");
const path = require("path");

exports.uploadFile = (req, res) => {
  if (!req.file) return res.status(400).json({ error: "File required" });

  const originalName = req.file.originalname.toLowerCase();
  const isCsv = originalName.endsWith(".csv");
  const isXlsx =
    originalName.endsWith(".xlsx") || originalName.endsWith(".xls");

  if (!isCsv && !isXlsx) {
    return res.status(400).json({ error: "Only CSV/XLSX allowed" });
  }

  const worker = new Worker(path.resolve(__dirname, "../worker-parser.js"), {
    workerData: {
      fileBuffer: req.file.buffer,
      fileType: isCsv ? "csv" : "xlsx",
      MONGO_URI: "mongodb://localhost:27017/assessment_db",
    },
  });

  worker.on("message", (msg) => {
    if (msg.type === "done")
      res.json({ status: "completed", result: msg.result });
    else if (msg.type === "error") res.status(500).json({ error: msg.error });
  });

  worker.on("error", (err) => {
    console.error("Worker error:", err);
    if (!res.headersSent) res.status(500).json({ error: err.message });
  });

  worker.on("exit", (code) => {
    if (code !== 0) console.error(`Worker stopped with exit code ${code}`);
  });
};
