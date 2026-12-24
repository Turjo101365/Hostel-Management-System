const { asyncHandler } = require("../utils/asyncHandler");
const { ensureMaintenanceTable } = require("../database/maintenanceTable");
const { queryOne } = require("../database/query");
const { STUDENT_TABLE } = require("../database/selects");

const registerDashboardRoutes = (router) => {
  router.get(
    "/dashboard/summary",
    asyncHandler(async (req, res) => {
      await ensureMaintenanceTable();
      const summary = await queryOne(`
        SELECT
          (SELECT COUNT(*) FROM ${STUDENT_TABLE}) AS totalStudents,
          (SELECT COUNT(*) FROM Room) AS totalRooms,
          (SELECT COUNT(*) FROM Room WHERE Current_Occupancy >= Capacity) AS occupiedRooms,
          (SELECT COUNT(*) FROM Room WHERE Current_Occupancy < Capacity) AS availableRooms,
          (SELECT COUNT(*) FROM Maintenance WHERE Status <> 'Completed') AS pendingMaintenance,
          (SELECT COUNT(*) FROM Student_Room_Booking WHERE Status = 'Pending') AS pendingBookingRequests,
          (
            SELECT COUNT(*)
            FROM Payment
            WHERE COALESCE(NULLIF(PaymentStatus, ''), Verification_Status, 'Pending') = 'Pending'
          ) AS pendingPaymentRequests,
          (SELECT ISNULL(SUM(Amount), 0) FROM Payment) AS totalCollection
      `);

      res.json({
        ...summary,
        lastUpdatedAt: new Date().toISOString(),
      });
    })
  );
};

module.exports = registerDashboardRoutes;
