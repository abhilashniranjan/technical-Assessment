const express = require("express");
const multer = require("multer");
const uploadController = require("../controllers/uploadController");

const router = express.Router();

// Multer memory storage
const storage = multer.memoryStorage();
const upload = multer({ storage }).single("file");

// Use upload as middleware (single file, field name 'file')
router.post("/upload", upload, uploadController.uploadFile);

module.exports = router;
