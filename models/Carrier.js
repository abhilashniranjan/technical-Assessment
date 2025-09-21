const mongoose = require("mongoose");

const CarrierSchema = new mongoose.Schema({
  company_name: { type: String, unique: true },
});

module.exports = mongoose.model("Carrier", CarrierSchema);
