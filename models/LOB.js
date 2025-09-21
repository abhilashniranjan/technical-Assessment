const mongoose = require("mongoose");

const LOBSchema = new mongoose.Schema({
  category_name: { type: String, unique: true },
});

module.exports = mongoose.model("LOB", LOBSchema);
