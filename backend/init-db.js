// Creates the HostelDB schema on a fresh database (e.g. Azure SQL) before the API starts.
// Safe to run on every boot: it does nothing once dbo.Users exists, and it never drops data.
const sql = require("mssql");
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const required = ["DB_SERVER", "DB_NAME", "DB_USER", "DB_PASS"];
const missing = required.filter((key) => !process.env[key]);

if (missing.length > 0) {
  console.warn(`[init-db] Skipping schema setup, missing env: ${missing.join(", ")}`);
  process.exit(0);
}

const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  server: process.env.DB_SERVER,
  database: process.env.DB_NAME,
  ...(process.env.DB_PORT ? { port: Number(process.env.DB_PORT) } : {}),
  options: {
    encrypt: process.env.DB_ENCRYPT === "true",
    trustServerCertificate: process.env.DB_TRUST_CERTIFICATE !== "false",
  },
  connectionTimeout: 60000,
  requestTimeout: 60000,
};

// Batches from HostelDB.sql that must not run against a hosted database:
// creating/switching databases is not allowed on Azure SQL, and the reset batch drops tables.
const isSkippedBatch = (batch) =>
  /CREATE\s+DATABASE/i.test(batch) || /^\s*USE\s+/im.test(batch) || /DROP\s+TABLE/i.test(batch);

const isOnlyComments = (batch) =>
  batch.split("\n").every((line) => !line.trim() || line.trim().startsWith("--"));

const run = async () => {
  // Azure SQL serverless can take a while to wake up, so retry the first connection.
  let pool;
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      pool = await new sql.ConnectionPool(dbConfig).connect();
      break;
    } catch (error) {
      console.warn(`[init-db] Connection attempt ${attempt} failed: ${error.message}`);
      if (attempt === 5) throw error;
      await new Promise((resolve) => setTimeout(resolve, 10000));
    }
  }

  const existing = await pool.request().query("SELECT OBJECT_ID('dbo.Users', 'U') AS id");
  if (existing.recordset[0].id) {
    console.log("[init-db] Schema already present, nothing to do.");
    await pool.close();
    return;
  }

  const script = fs.readFileSync(path.join(__dirname, "HostelDB.sql"), "utf8");
  const batches = script
    .split(/^\s*GO\s*$/gim)
    .map((batch) => batch.trim())
    .filter((batch) => batch && !isOnlyComments(batch) && !isSkippedBatch(batch));

  console.log(`[init-db] Creating schema (${batches.length} batches)...`);
  for (const batch of batches) {
    await pool.request().batch(batch);
  }
  console.log("[init-db] Schema created.");
  await pool.close();
};

run().catch((error) => {
  console.error("[init-db] Failed:", error.message);
  process.exit(1);
});
