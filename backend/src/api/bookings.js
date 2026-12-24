const { asyncHandler } = require("../utils/asyncHandler");
const { normalizeString, parsePositiveInt } = require("../utils/values");
const { BOOKING_REQUEST_STATUSES, normalizeApprovalStatus } = require("../data/statuses");
const { queryRows, queryOne } = require("../database/query");
const { studentRoomBookingSelectQuery, STUDENT_TABLE, bookingSelectQuery } = require("../database/selects");
const sql = require("mssql");
const { ensureDefaultRoomInventory } = require("../services/roomInventory");
const { refreshPublicRoomAvailability } = require("../services/publicRoomRefresh");
const { getBookingById, getRoomById } = require("../database/lookups");
const { getPreferredAvailableRoomForCategory, getRoomAvailability, syncRoomOccupancy } = require("../services/roomAvailability");
const { getPool } = require("../database/pool");
const { reseedRoommatesForStudent } = require("../services/roommates");
const { ensurePublicRoomShowcaseTable } = require("../database/publicRoomsTable");

const registerBookingRoutes = (router) => {
  router.get(
    "/booking-requests",
    asyncHandler(async (req, res) => {
      const requestedStatus = normalizeString(req.query.status);
      const normalizedStatus = requestedStatus
        ? BOOKING_REQUEST_STATUSES.find(
            (status) => status.toLowerCase() === requestedStatus.toLowerCase()
          )
        : null;

      if (requestedStatus && !normalizedStatus) {
        res.status(400).json({
          message: `Invalid status. Allowed values: ${BOOKING_REQUEST_STATUSES.join(", ")}.`,
        });
        return;
      }

      const whereClause = normalizedStatus ? "WHERE sb.Status = @status" : "";
      const rows = await queryRows(
        `
          ${studentRoomBookingSelectQuery}
          ${whereClause}
          ORDER BY sb.Booked_At DESC, sb.Booking_Transaction_id DESC
        `,
        normalizedStatus
          ? (request) => request.input("status", sql.NVarChar(20), normalizedStatus)
          : undefined
      );

      res.json(rows);
    })
  );

  router.put(
    "/booking-requests/:id",
    asyncHandler(async (req, res) => {
      await ensureDefaultRoomInventory();
      await refreshPublicRoomAvailability();

      const bookingId = parsePositiveInt(req.params.id);
      const requestedStatus = normalizeString(req.body.status || "Approved");
      const normalizedStatus =
        requestedStatus.toLowerCase() === "accepted"
          ? "Approved"
          : BOOKING_REQUEST_STATUSES.find(
              (status) => status.toLowerCase() === requestedStatus.toLowerCase()
            );

      if (!bookingId) {
        res.status(400).json({ message: "A valid booking request ID is required." });
        return;
      }

      if (!normalizedStatus) {
        res.status(400).json({
          message: `Invalid status. Allowed values: ${BOOKING_REQUEST_STATUSES.join(", ")}.`,
        });
        return;
      }

      const existingBooking = await getBookingById(bookingId);

      if (!existingBooking) {
        res.status(404).json({ message: "Booking request not found." });
        return;
      }

      if (existingBooking.status === normalizedStatus) {
        res.json(existingBooking);
        return;
      }

      if (existingBooking.status !== "Pending") {
        res.status(409).json({ message: "Only pending booking requests can be updated." });
        return;
      }

      const student = await queryOne(
        `
          SELECT
            Student_id AS student_id,
            Room_id AS room_id
          FROM ${STUDENT_TABLE}
          WHERE Student_id = @studentId
        `,
        (request) => request.input("studentId", sql.Int, existingBooking.student_id)
      );

      if (!student) {
        res.status(404).json({ message: "Student account not found." });
        return;
      }

      if (normalizedStatus === "Approved") {
        if (!existingBooking.payment_id) {
          res.status(400).json({ message: "A payment record is required before approval." });
          return;
        }

        const normalizedPaymentStatus = normalizeApprovalStatus(existingBooking.payment_status);
        if (normalizedPaymentStatus !== "Approved") {
          res.status(409).json({
            message:
              "Payment is still pending. Approve the payment request first, then approve the booking.",
          });
          return;
        }
      }

      let allocatedRoom = null;

      if (normalizedStatus === "Approved") {
        allocatedRoom =
          existingBooking.allocated_room_id
            ? await getRoomById(existingBooking.allocated_room_id)
            : await getPreferredAvailableRoomForCategory(existingBooking.requested_room_category);

        if (!allocatedRoom) {
          await refreshPublicRoomAvailability({ force: true });
          res.status(409).json({
            message:
              "No physical rooms are currently available for this booking. Availability has been refreshed.",
          });
          return;
        }

        const roomAvailability = await getRoomAvailability(allocatedRoom.room_id);

        if (
          !roomAvailability ||
          Number(roomAvailability.current_occupancy || 0) >= Number(roomAvailability.capacity || 0)
        ) {
          await refreshPublicRoomAvailability({ force: true });
          res.status(409).json({
            message: "The selected room was just taken. Please refresh and try approving again.",
          });
          return;
        }
      }

      const pool = await getPool();
      const transaction = new sql.Transaction(pool);
      await transaction.begin();

      try {
        if (normalizedStatus === "Approved") {
          await transaction
            .request()
            .input("studentId", sql.Int, existingBooking.student_id)
            .input("roomId", sql.Int, allocatedRoom.room_id)
            .query(`
              UPDATE ${STUDENT_TABLE}
              SET Room_id = @roomId
              WHERE Student_id = @studentId
            `);
        }

        await transaction
          .request()
          .input("bookingId", sql.Int, bookingId)
          .input("status", sql.NVarChar(20), normalizedStatus)
          .input("roomId", sql.Int, allocatedRoom?.room_id || null)
          .query(`
            UPDATE Student_Room_Booking
            SET Status = @status,
                Allocated_Room_id = CASE
                  WHEN @status = 'Approved' THEN @roomId
                  ELSE Allocated_Room_id
                END
            WHERE Booking_Transaction_id = @bookingId
          `);

        await transaction.commit();
      } catch (error) {
        try {
          await transaction.rollback();
        } catch (rollbackError) {
          // Ignore rollback errors and surface the original failure.
        }
        throw error;
      }

      if (normalizedStatus === "Approved") {
        await reseedRoommatesForStudent(existingBooking.student_id, allocatedRoom.room_id);
        await syncRoomOccupancy([student.room_id, allocatedRoom.room_id]);
        await refreshPublicRoomAvailability({ force: true });
      }

      const updatedBooking = await getBookingById(bookingId);
      res.json(updatedBooking);
    })
  );

  router.get(
    "/bookings",
    asyncHandler(async (req, res) => {
      await ensurePublicRoomShowcaseTable();
      const rows = await queryRows(`${bookingSelectQuery} ORDER BY sb.Booked_At DESC, sb.Booking_Transaction_id DESC`);
      res.json(rows);
    })
  );
};

module.exports = registerBookingRoutes;
