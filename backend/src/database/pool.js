const sql = require("mssql");

const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  server: process.env.DB_SERVER,
  database: process.env.DB_NAME,
  ...(process.env.DB_PORT ? { port: Number(process.env.DB_PORT) } : {}),
  options: {
    ...(!process.env.DB_PORT && process.env.DB_INSTANCE
      ? { instanceName: String(process.env.DB_INSTANCE).trim() }
      : {}),
    encrypt: process.env.DB_ENCRYPT === "true",
    trustServerCertificate: process.env.DB_TRUST_CERTIFICATE !== "false",
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },
};

const missingDatabaseConfigMessage =
  "Database configuration is missing. Set DB_USER, DB_PASS, DB_SERVER, and DB_NAME in backend/.env.";

let poolPromise = null;

const hasDatabaseConfig = () =>
  Boolean(dbConfig.user && dbConfig.password && dbConfig.server && dbConfig.database);

const getPool = async () => {
  if (!hasDatabaseConfig()) {
    throw new Error(missingDatabaseConfigMessage);
  }

  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool(dbConfig)
      .connect()
      .then((pool) => {
        console.log("Connected to MSSQL");
        return pool;
      })
      .catch((error) => {
        poolPromise = null;
        throw error;
      });
  }

  return poolPromise;
};

module.exports = {
  dbConfig,
  missingDatabaseConfigMessage,
  hasDatabaseConfig,
  getPool,
};
