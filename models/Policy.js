const mongoose = require("mongoose");

const PolicySchema = new mongoose.Schema({
  policy_number: { type: String, unique: true, required: true },
  policy_start_date: Date,
  policy_end_date: Date,
  category: { type: mongoose.Schema.Types.ObjectId, ref: "LOB" },
  carrier: { type: mongoose.Schema.Types.ObjectId, ref: "Carrier" },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  account: { type: mongoose.Schema.Types.ObjectId, ref: "Account" },
  agent: { type: mongoose.Schema.Types.ObjectId, ref: "Agent" },
});

module.exports = mongoose.model("Policy", PolicySchema);
