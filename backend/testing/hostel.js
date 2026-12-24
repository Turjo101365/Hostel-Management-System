// Starts the API on its own temporary database and gives small request helpers.
const { spawn } = require("node:child_process");
const { randomBytes } = require("node:crypto");
const net = require("node:net");
const path = require("node:path");
const jwt = require("jsonwebtoken");
const sql = require("mssql");

const BACKEND = path.join(__dirname, "..");
const JWT_SECRET = randomBytes(24).toString("hex");

const connect = (database) =>
  new sql.ConnectionPool({
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    server: process.env.DB_SERVER,
    port: Number(process.env.DB_PORT || 1433),
    database,
    options: { encrypt: process.env.DB_ENCRYPT === "true", trustServerCertificate: true },
  }).connect();

const freePort = () =>
  new Promise((resolve) => {
    const probe = net.createServer().listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });

const run = (file, env) =>
  new Promise((resolve, reject) => {
    let output = "";
    const child = spawn(process.execPath, [file], { cwd: BACKEND, env, timeout: 30000 });
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(output))));
  });

const startHostel = async ({ prepare, timeZone = "UTC" } = {}) => {
  const database = `HostelTest_${randomBytes(6).toString("hex")}`;
  const master = await connect("master");
  await master.request().query(`CREATE DATABASE ${database}`);

  let pool;
  let server;
  const stop = async () => {
    if (server && server.exitCode === null) {
      const gone = new Promise((resolve) => server.once("exit", resolve));
      server.kill();
      await gone;
    }
    await pool?.close();
    await master.request().query(`
      ALTER DATABASE ${database} SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
      DROP DATABASE ${database};
    `);
    await master.close();
  };

  try {
    const port = await freePort();
    const env = { ...process.env, DB_NAME: database, PORT: String(port), JWT_SECRET, NODE_ENV: "test", TZ: timeZone };
    await run("init-db.js", env);
    pool = await connect(database);
    const query = async (text) => (await pool.request().query(text)).recordset;
    await prepare?.(query);

    let log = "";
    server = spawn(process.execPath, ["index.js"], { cwd: BACKEND, env });
    server.stdout.on("data", (chunk) => (log += chunk));
    server.stderr.on("data", (chunk) => (log += chunk));

    const request = async (method, url, body, token) => {
      const response = await fetch(`http://127.0.0.1:${port}${url}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(20000),
      });
      return { status: response.status, body: await response.json() };
    };

    // The set-up is finished once the default rooms are in.
    for (let attempt = 0; ; attempt += 1) {
      const [rooms] = await query("SELECT COUNT(*) AS total FROM Room");
      const ready =
        rooms.total >= 22 &&
        (await request("GET", "/api/health").then((reply) => reply.status === 200, () => false));
      if (ready) break;
      if (attempt > 100 || /DB Connection Failed/.test(log)) throw new Error(`The API did not start:\n${log}`);
      await new Promise((resolve) => setTimeout(resolve, 200));
    }

    const [admin] = await query("SELECT TOP 1 id, email, Role AS role FROM Users ORDER BY id");
    let students = 0;

    return {
      query,
      stop,
      adminToken: jwt.sign(admin, JWT_SECRET, { expiresIn: "10m" }),
      get: (url, token) => request("GET", url, null, token),
      post: (url, body, token) => request("POST", url, body, token),
      put: (url, body, token) => request("PUT", url, body, token),
      remove: (url, token) => request("DELETE", url, null, token),
      addStudent: async () => {
        students += 1;
        const reply = await request("POST", "/api/student-auth/register", {
          name: `Student ${students}`,
          email: `student${students}@example.com`,
          password: "a-test-password",
        });
        if (!reply.body.token) throw new Error(`Sign-up failed: ${JSON.stringify(reply.body)}`);
        return { id: reply.body.user.id, token: reply.body.token };
      },
    };
  } catch (error) {
    await stop();
    throw error;
  }
};

module.exports = { startHostel };
