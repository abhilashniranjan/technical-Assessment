const { parentPort, workerData } = require("worker_threads");
const { parse } = require("csv-parse/sync");
const xlsx = require("xlsx");
const mongoose = require("mongoose");
const iconv = require("iconv-lite"); // For UTF-16 CSV
const Models = require("./models/index"); // adjust path as needed

// Connect to MongoDB
async function connectDB(uri) {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("Connected to MongoDB");
  }
}

// Normalize keys: lowercase & trim
function normalizeKeys(row) {
  const obj = {};
  Object.keys(row).forEach((k) => {
    obj[k.toLowerCase().trim()] = row[k];
  });
  return obj;
}

// Parse CSV (UTF-8 / UTF-16 + BOM safe)
function parseCSVBuffer(buffer) {
  // Try UTF-8 first
  let csvString = iconv.decode(buffer, "utf-8");
  if (!csvString.includes(",")) {
    // If no commas, maybe UTF-16LE
    csvString = iconv.decode(buffer, "utf16-le");
  }

  // Remove BOM if exists
  if (csvString.charCodeAt(0) === 0xfeff) csvString = csvString.slice(1);

  console.log("CSV preview (first 200 chars):", csvString.slice(0, 200));

  const records = parse(csvString, {
    columns: (header) => header.map((h) => h.toLowerCase().trim()),
    skip_empty_lines: true,
  });

  console.log(`CSV parsed rows: ${records.length}`);
  if (records.length > 0)
    console.log("Sample CSV keys:", Object.keys(records[0]));
  return records;
}

// Parse XLSX
function parseXLSXBuffer(buffer) {
  const workbook = xlsx.read(buffer, { type: "buffer" });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  const rows = xlsx.utils.sheet_to_json(sheet, { defval: null });
  console.log(`XLSX parsed rows: ${rows.length}`);
  if (rows.length > 0) console.log("Sample XLSX keys:", Object.keys(rows[0]));
  return rows.map(normalizeKeys);
}

// Convert Excel date to local midnight (no timezone shift)
function parseExcelDate(value) {
  if (typeof value === "number") {
    const parsed = xlsx.SSF.parse_date_code(value);
    if (parsed) return new Date(parsed.y, parsed.m - 1, parsed.d);
  }
  if (!value) return null;
  const date = new Date(value);
  return isNaN(date.getTime())
    ? null
    : new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// Process records and upsert into MongoDB
async function processRecords(records) {
  const { Agent, User, Account, LOB, Carrier, Policy } = Models;
  let inserted = 0,
    updated = 0,
    skipped = 0;

  for (const row of records) {
    try {
      const agentName = (
        row.agent ||
        row.agent_name ||
        row.producer ||
        "Unknown"
      )
        .toString()
        .trim();
      const firstName = (row.firstname || row.first_name || "")
        .toString()
        .trim();
      const dob = row.dob ? parseExcelDate(row.dob) : null;
      const email = (row.email || "").trim();
      const userType = (
        row.usertype ||
        row.userType ||
        row["user type"] ||
        ""
      ).trim();
      const accountName = (row.account_name || row.account_type || "").trim();
      const categoryName = (
        row.category_name ||
        row["policy_mode"] ||
        "Unknown"
      ).trim();
      const companyName = (
        row.company_name ||
        row["policy_type"] ||
        "Unknown"
      ).trim();
      const policyNumber = (row.policy_number || "").toString().trim();
      const policyStart = row.policy_start_date
        ? parseExcelDate(row.policy_start_date)
        : null;
      const policyEnd = row.policy_end_date
        ? parseExcelDate(row.policy_end_date)
        : null;
      const address = row.address || "";
      const phone = row.phone || "";
      const state = row.state || "";
      const zip = row.zip || "";

      if (!policyNumber) {
        skipped++;
        console.log("Skipped row (no policy_number):", row);
        continue;
      }

      // Upsert Agent
      const agentDoc = await Agent.findOneAndUpdate(
        { name: agentName },
        { name: agentName },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      // Upsert User
      let userQuery = {};
      if (email) userQuery.email = email;
      else if (phone) userQuery.phone = phone;
      else userQuery.firstName = firstName || "Unknown";

      const userDoc = await User.findOneAndUpdate(
        userQuery,
        { firstName, dob, email, userType, phone, address, state, zip },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      // Upsert Account
      const accountDoc = await Account.findOneAndUpdate(
        { name: accountName, user: userDoc._id },
        { name: accountName, user: userDoc._id },
        { upsert: true, new: true }
      );

      // Upsert LOB
      const lobDoc = await LOB.findOneAndUpdate(
        { category_name: categoryName },
        { category_name: categoryName },
        { upsert: true, new: true }
      );

      // Upsert Carrier
      const carrierDoc = await Carrier.findOneAndUpdate(
        { company_name: companyName },
        { company_name: companyName },
        { upsert: true, new: true }
      );

      // Upsert Policy
      const existingPolicy = await Policy.findOne({
        policy_number: policyNumber,
      });
      if (existingPolicy) {
        existingPolicy.policy_start_date = policyStart;
        existingPolicy.policy_end_date = policyEnd;
        existingPolicy.category = lobDoc._id;
        existingPolicy.carrier = carrierDoc._id;
        existingPolicy.user = userDoc._id;
        existingPolicy.account = accountDoc._id;
        existingPolicy.agent = agentDoc._id;
        await existingPolicy.save();
        updated++;
      } else {
        await Policy.create({
          policy_number: policyNumber,
          policy_start_date: policyStart,
          policy_end_date: policyEnd,
          category: lobDoc._id,
          carrier: carrierDoc._id,
          user: userDoc._id,
          account: accountDoc._id,
          agent: agentDoc._id,
        });
        inserted++;
      }

      console.log(`Processed policy: ${policyNumber}`);
    } catch (err) {
      skipped++;
      console.error("Row error:", err.stack, "Row:", row);
    }
  }

  return { inserted, updated, skipped };
}

// Main worker execution
(async () => {
  try {
    const { fileBuffer, fileType, MONGO_URI } = workerData;
    await connectDB(MONGO_URI);

    const records =
      fileType === "csv"
        ? parseCSVBuffer(fileBuffer)
        : parseXLSXBuffer(fileBuffer);

    if (!records.length) throw new Error("No records found in the file");

    console.log("Total records to process:", records.length);
    const result = await processRecords(records);
    parentPort.postMessage({ type: "done", result });
  } catch (err) {
    parentPort.postMessage({ type: "error", error: err.stack });
  } finally {
    await mongoose.disconnect();
  }
})();
