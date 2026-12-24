const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const { asyncHandler } = require("./src/utils/asyncHandler");
const { CLIENT_ORIGINS, LOCAL_ORIGIN_REGEX } = require("./src/config/cors");
const { missingDatabaseConfigMessage, hasDatabaseConfig, getPool } = require("./src/database/pool");
const { ensureUserColumns, ensureAdminInvitationsTable, ensureFixedSuperAdminAccount } = require("./src/database/usersTable");
const { ensureStudentsTable } = require("./src/database/studentsTable");
const { ensurePublicRoomShowcaseTable } = require("./src/database/publicRoomsTable");
const { ensureDefaultRoomInventory } = require("./src/services/roomInventory");
const { refreshPublicRoomAvailability, startPublicRoomAvailabilityRefreshLoop } = require("./src/services/publicRoomRefresh");
const { authenticateToken, authorizeRoles } = require("./src/middleware/auth");
const {
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword,
  authMe,
  updateProfile,
  inviteAdmin,
} = require("./src/handlers/adminAuth");
const {
  registerStudent,
  loginStudent,
  forgotStudentPassword,
  resetStudentPassword,
  studentAuthMe,
  updateStudentProfile,
} = require("./src/handlers/studentAuth");
const registerRoomRoutes = require("./src/api/rooms");
const registerBlockRoutes = require("./src/api/blocks");
const registerStudentRoutes = require("./src/api/students");
const registerPaymentRoutes = require("./src/api/payments");
const registerBookingRoutes = require("./src/api/bookings");
const registerMessRoutes = require("./src/api/mess");
const registerAdminRoutes = require("./src/api/admins");
const registerDashboardRoutes = require("./src/api/dashboard");
const registerPublicRoomRoutes = require("./src/api/publicRooms");
const registerStudentBookingRoutes = require("./src/api/studentBookings");
const registerFeeRoutes = require("./src/api/fees");
const registerMaintenanceRoutes = require("./src/api/maintenance");
const registerLeaveRoutes = require("./src/api/leaves");
const { registerStudentRepairRoutes, registerStudentLeaveRoutes } = require("./src/api/studentRequests");
const { registerStudentRoomChangeRoutes, registerRoomChangeRoutes } = require("./src/api/roomChanges");

const app = express();

const PORT = Number(process.env.PORT || 5000);
app.use(
  cors({
    origin(origin, callback) {
      const isAllowedLocalOrigin = origin && LOCAL_ORIGIN_REGEX.test(origin);
      if (
        !origin ||
        CLIENT_ORIGINS.length === 0 ||
        CLIENT_ORIGINS.includes(origin) ||
        isAllowedLocalOrigin
      ) {
        callback(null, true);
        return;
      }

      callback(null, false);
    },
  })
);
app.use(express.json());

const protectedRouter = express.Router();
protectedRouter.use(authenticateToken);
protectedRouter.use(authorizeRoles("Admin"));
protectedRouter.use(
  asyncHandler(async (req, res, next) => {
    await ensureStudentsTable();
    await ensurePublicRoomShowcaseTable();
    next();
  })
);

registerDashboardRoutes(protectedRouter);

registerBookingRoutes(protectedRouter);

registerRoomChangeRoutes(protectedRouter);

registerFeeRoutes(protectedRouter);

registerMaintenanceRoutes(protectedRouter);

registerLeaveRoutes(protectedRouter);

registerAdminRoutes(protectedRouter);

registerStudentRoutes(protectedRouter);

registerRoomRoutes(protectedRouter);

registerBlockRoutes(protectedRouter);

registerPaymentRoutes(protectedRouter);

registerMessRoutes(protectedRouter);

app.get("/", (req, res) => {
  res.json({
    message: "HostelMS backend is running.",
    health: "/api/health",
  });
});

app.get(
  "/api/health",
  asyncHandler(async (req, res) => {
    try {
      await getPool();
      await ensureUserColumns();
      await ensureAdminInvitationsTable();
      await ensureStudentsTable();
      await ensurePublicRoomShowcaseTable();

      res.json({
        status: "ok",
        database: "connected",
      });
    } catch (error) {
      res.status(503).json({
        status: "degraded",
        database: "disconnected",
        message: error.message,
      });
    }
  })
);

app.post("/register", asyncHandler(registerUser));
app.post("/login", asyncHandler(loginUser));
app.post("/forgot-password", asyncHandler(forgotPassword));
app.post("/reset-password", asyncHandler(resetPassword));

app.post("/api/auth/register", asyncHandler(registerUser));
app.post("/api/auth/login", asyncHandler(loginUser));
app.post("/api/auth/forgot-password", asyncHandler(forgotPassword));
app.post("/api/auth/reset-password", asyncHandler(resetPassword));
app.get("/api/auth/me", authenticateToken, authorizeRoles("Admin"), asyncHandler(authMe));
app.put("/api/auth/me", authenticateToken, authorizeRoles("Admin"), asyncHandler(updateProfile));
app.post(
  "/api/invite-admin",
  authenticateToken,
  authorizeRoles("SuperAdmin"),
  asyncHandler(inviteAdmin)
);
app.post("/api/student-auth/register", asyncHandler(registerStudent));
app.post("/api/student-auth/login", asyncHandler(loginStudent));
app.post("/api/student-auth/forgot-password", asyncHandler(forgotStudentPassword));
app.post("/api/student-auth/reset-password", asyncHandler(resetStudentPassword));
app.get(
  "/api/student-auth/me",
  authenticateToken,
  authorizeRoles("Student"),
  asyncHandler(studentAuthMe)
);
app.put(
  "/api/student-auth/me",
  authenticateToken,
  authorizeRoles("Student"),
  asyncHandler(updateStudentProfile)
);
registerStudentBookingRoutes(app);

registerStudentRoomChangeRoutes(app);

registerStudentRepairRoutes(app);

registerStudentLeaveRoutes(app);

registerPublicRoomRoutes(app);

app.use("/api", protectedRouter);

app.use((error, req, res, next) => {
  console.error(error);

  if (res.headersSent) {
    next(error);
    return;
  }

  res.status(500).json({
    message: error.message || "Something went wrong.",
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);

  if (!hasDatabaseConfig()) {
    console.warn(missingDatabaseConfigMessage);
    return;
  }

  getPool()
    .then(() => ensureUserColumns())
    .then(() => ensureFixedSuperAdminAccount())
    .then(() => ensureStudentsTable())
    .then(() => ensurePublicRoomShowcaseTable())
    .then(() => ensureDefaultRoomInventory())
    .then(() => refreshPublicRoomAvailability({ force: true }))
    .then(() => startPublicRoomAvailabilityRefreshLoop())
    .catch((error) => {
      console.error("DB Connection Failed:", error);
      console.error(error.stack);
    });
});

module.exports = app;
