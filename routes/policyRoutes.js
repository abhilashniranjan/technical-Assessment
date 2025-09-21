const express = require("express");
const policyController = require("../controllers/policyController");

const router = express.Router();

router.get("/policy/search", policyController.searchPolicy);
router.get("/policy/aggregated-by-user", policyController.aggregateByUser);

module.exports = router;
