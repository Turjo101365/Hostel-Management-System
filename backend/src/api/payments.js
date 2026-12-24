const { asyncHandler } = require("../utils/asyncHandler");
const { normalizeString, parsePositiveInt, parseDateValue, normalizeNullableString } = require("../utils/values");
const { PAYMENT_VERIFICATION_STATUSES, normalizeApprovalStatus } = require("../data/statuses");
const { queryRows, queryOne, getNextId, executeQuery, withExplicitPaymentId } = require("../database/query");
const { paymentSelectQuery, STUDENT_TABLE } = require("../database/selects");
const sql = require("mssql");
const { getPaymentById, getBookingByPaymentId, getRoomById, getBookingById } = require("../database/lookups");
const { ensureDefaultRoomInventory } = require("../services/roomInventory");
const { refreshPublicRoomAvailability } = require("../services/publicRoomRefresh");
const { getPreferredAvailableRoomForCategory, getRoomAvailability, syncRoomOccupancy } = require("../services/roomAvailability");
const { getPool } = require("../database/pool");
const { reseedRoommatesForStudent } = require("../services/roommates");

const registerPaymentRoutes = (router) => {
  router.get(
    "/payments",
    asyncHandler(async (req, res) => {
      const requestedStatus = normalizeString(req.query.status);
      const normalizedStatus = requestedStatus
        ? PAYMENT_VERIFICATION_STATUSES.find(
            (status) => status.toLowerCase() === requestedStatus.toLowerCase()
          )
        : null;

      if (requestedStatus && !normalizedStatus) {
        res.status(400).json({
          message: `Invalid status. Allowed values: ${PAYMENT_VERIFICATION_STATUSES.join(", ")}.`,
        });
        return;
      }

      const whereClause = normalizedStatus
        ? "WHERE COALESCE(NULLIF(p.PaymentStatus, ''), p.Verification_Status, 'Pending') = @status"
        : "";
      const rows = await queryRows(
        `${paymentSelectQuery} ${whereClause} ORDER BY p.Payment_Date DESC, p.Payment_id DESC`,
        normalizedStatus
          ? (request) => request.input("status", sql.NVarChar(20), normalizedStatus)
          : undefined
      );

      res.json(rows);
    })
  );

  router.post(
    "/payments",
    asyncHandler(async (req, res) => {
      const studentId = parsePositiveInt(req.body.student_id);
      const amount = parsePositiveInt(req.body.amount);
      const paymentDate = parseDateValue(req.body.payment_date);
      const month = normalizeString(req.body.month);
      const adminId = parsePositiveInt(req.user?.id);
      const requestedStatus = normalizeString(
        req.body.status ?? req.body.payment_status ?? req.body.verification_status ?? "Approved"
      );
      const normalizedStatus =
        requestedStatus.toLowerCase() === "verified"
          ? "Approved"
          : PAYMENT_VERIFICATION_STATUSES.find(
              (status) => status.toLowerCase() === requestedStatus.toLowerCase()
            );
      const verificationNote = normalizeNullableString(req.body.verification_note);
      const reviewedAt = normalizedStatus === "Pending" ? null : new Date();
      const reviewedBy = normalizedStatus === "Pending" ? null : adminId;

      if (!studentId) {
        res.status(400).json({ message: "Please choose a valid student." });
        return;
      }

      if (!amount) {
        res.status(400).json({ message: "Amount must be a positive number." });
        return;
      }

      if (!paymentDate) {
        res.status(400).json({ message: "Payment date is required." });
        return;
      }

      if (!month) {
        res.status(400).json({ message: "Month is required." });
        return;
      }

      if (!normalizedStatus) {
        res.status(400).json({
          message: `Invalid status. Allowed values: ${PAYMENT_VERIFICATION_STATUSES.join(", ")}.`,
        });
        return;
      }

      const student = await queryOne(
        `SELECT Student_id AS student_id FROM ${STUDENT_TABLE} WHERE Student_id = @studentId`,
        (request) => request.input("studentId", sql.Int, studentId)
      );

      if (!student) {
        res.status(400).json({ message: "The selected student does not exist." });
        return;
      }

      const paymentId = await getNextId("Payment", "Payment_id");

      await executeQuery(
        withExplicitPaymentId(`
          INSERT INTO Payment (
            Payment_id,
            Student_id,
            Amount,
            Payment_Date,
            [Month],
            PaymentStatus,
            Verification_Status,
            VerifiedBy,
            VerifiedAt,
            Verified_By_Admin_Id,
            Verified_At,
            Verification_Note
          )
          VALUES (
            @paymentId,
            @studentId,
            @amount,
            @paymentDate,
            @month,
            @status,
            @status,
            @reviewedBy,
            @reviewedAt,
            @reviewedBy,
            @reviewedAt,
            @verificationNote
          )
        `),
        (request) =>
          request
            .input("paymentId", sql.Int, paymentId)
            .input("studentId", sql.Int, studentId)
            .input("amount", sql.Int, amount)
            .input("paymentDate", sql.Date, paymentDate)
            .input("month", sql.NVarChar(20), month)
            .input("status", sql.NVarChar(20), normalizedStatus)
            .input("reviewedBy", sql.Int, reviewedBy)
            .input("reviewedAt", sql.DateTime, reviewedAt)
            .input("verificationNote", sql.NVarChar(250), verificationNote)
      );

      const payment = await getPaymentById(paymentId);
      res.status(201).json(payment);
    })
  );

  router.put(
    "/payments/:id",
    asyncHandler(async (req, res) => {
      const paymentId = parsePositiveInt(req.params.id);
      const studentId = parsePositiveInt(req.body.student_id);
      const amount = parsePositiveInt(req.body.amount);
      const paymentDate = parseDateValue(req.body.payment_date);
      const month = normalizeString(req.body.month);

      if (!paymentId) {
        res.status(400).json({ message: "A valid payment ID is required." });
        return;
      }

      if (!studentId) {
        res.status(400).json({ message: "Please choose a valid student." });
        return;
      }

      if (!amount) {
        res.status(400).json({ message: "Amount must be a positive number." });
        return;
      }

      if (!paymentDate) {
        res.status(400).json({ message: "Payment date is required." });
        return;
      }

      if (!month) {
        res.status(400).json({ message: "Month is required." });
        return;
      }

      const existingPayment = await queryOne(
        "SELECT Payment_id AS payment_id FROM Payment WHERE Payment_id = @paymentId",
        (request) => request.input("paymentId", sql.Int, paymentId)
      );

      if (!existingPayment) {
        res.status(404).json({ message: "Payment record not found." });
        return;
      }

      const student = await queryOne(
        `SELECT Student_id AS student_id FROM ${STUDENT_TABLE} WHERE Student_id = @studentId`,
        (request) => request.input("studentId", sql.Int, studentId)
      );

      if (!student) {
        res.status(400).json({ message: "The selected student does not exist." });
        return;
      }

      await executeQuery(
        `
          UPDATE Payment
          SET Student_id = @studentId,
              Amount = @amount,
              Payment_Date = @paymentDate,
              [Month] = @month
          WHERE Payment_id = @paymentId
        `,
        (request) =>
          request
            .input("paymentId", sql.Int, paymentId)
            .input("studentId", sql.Int, studentId)
            .input("amount", sql.Int, amount)
            .input("paymentDate", sql.Date, paymentDate)
            .input("month", sql.NVarChar(20), month)
      );

      const payment = await getPaymentById(paymentId);
      res.json(payment);
    })
  );

  router.delete(
    "/payments/:id",
    asyncHandler(async (req, res) => {
      const paymentId = parsePositiveInt(req.params.id);

      if (!paymentId) {
        res.status(400).json({ message: "A valid payment ID is required." });
        return;
      }

      const existingPayment = await queryOne(
        "SELECT Payment_id AS payment_id FROM Payment WHERE Payment_id = @paymentId",
        (request) => request.input("paymentId", sql.Int, paymentId)
      );

      if (!existingPayment) {
        res.status(404).json({ message: "Payment record not found." });
        return;
      }

      await executeQuery(
        "DELETE FROM Payment WHERE Payment_id = @paymentId",
        (request) => request.input("paymentId", sql.Int, paymentId)
      );

      res.json({ message: "Payment deleted successfully." });
    })
  );

  // Verify payment (mark as received/verified)
  router.put(
    "/payments/:id/verify",
    asyncHandler(async (req, res) => {
      await ensureDefaultRoomInventory();
      await refreshPublicRoomAvailability();

      const paymentId = parsePositiveInt(req.params.id);
      const adminId = parsePositiveInt(req.user?.id);

      if (!paymentId) {
        res.status(400).json({ message: "A valid payment ID is required." });
        return;
      }

      if (!adminId) {
        res.status(401).json({ message: "Admin authentication is required." });
        return;
      }

      const existingPayment = await queryOne(
        `
          SELECT 
            Payment_id AS payment_id,
            COALESCE(NULLIF(PaymentStatus, ''), Verification_Status, 'Pending') AS payment_status,
            Student_id AS student_id,
            Booking_Transaction_id AS booking_transaction_id
          FROM Payment 
          WHERE Payment_id = @paymentId
        `,
        (request) => request.input("paymentId", sql.Int, paymentId)
      );

      if (!existingPayment) {
        res.status(404).json({ message: "Payment not found." });
        return;
      }

      const currentPaymentStatus = normalizeApprovalStatus(existingPayment.payment_status);
      const isAlreadyApproved = currentPaymentStatus === "Approved";
      const now = new Date();

      if (!isAlreadyApproved) {
        await executeQuery(
          `
            UPDATE Payment
            SET PaymentStatus = 'Approved',
                Verification_Status = 'Approved',
                VerifiedBy = @adminId,
                VerifiedAt = @verifiedAt,
                Verified_By_Admin_Id = @adminId,
                Verified_At = @verifiedAt
            WHERE Payment_id = @paymentId
          `,
          (request) =>
            request
              .input("paymentId", sql.Int, paymentId)
              .input("adminId", sql.Int, adminId)
              .input("verifiedAt", sql.DateTime, now)
        );
      }

      let booking = await getBookingByPaymentId(paymentId);

      if (booking && booking.status === "Pending") {
        const student = await queryOne(
          `
            SELECT
              Student_id AS student_id,
              Room_id AS room_id
            FROM ${STUDENT_TABLE}
            WHERE Student_id = @studentId
          `,
          (request) => request.input("studentId", sql.Int, booking.student_id)
        );

        if (!student) {
          res.status(404).json({ message: "Student account not found for this payment request." });
          return;
        }

        const allocatedRoom =
          booking.allocated_room_id
            ? await getRoomById(booking.allocated_room_id)
            : await getPreferredAvailableRoomForCategory(booking.requested_room_category);

        if (!allocatedRoom) {
          await refreshPublicRoomAvailability({ force: true });
          res.status(409).json({
            message:
              "Payment approved, but no physical room is currently available. Please refresh and try again.",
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
            message:
              "Payment approved, but the room was just occupied. Refresh availability and accept again.",
          });
          return;
        }

        const pool = await getPool();
        const transaction = new sql.Transaction(pool);
        await transaction.begin();

        try {
          await transaction
            .request()
            .input("studentId", sql.Int, booking.student_id)
            .input("roomId", sql.Int, allocatedRoom.room_id)
            .query(`
              UPDATE ${STUDENT_TABLE}
              SET Room_id = @roomId
              WHERE Student_id = @studentId
            `);

          await transaction
            .request()
            .input("bookingId", sql.Int, booking.booking_transaction_id)
            .input("roomId", sql.Int, allocatedRoom.room_id)
            .query(`
              UPDATE Student_Room_Booking
              SET Status = 'Approved',
                  Allocated_Room_id = @roomId
              WHERE Booking_Transaction_id = @bookingId
            `);

          await transaction.commit();
        } catch (transactionError) {
          try {
            await transaction.rollback();
          } catch (rollbackError) {
            // Ignore rollback errors and surface the original failure.
          }
          throw transactionError;
        }

        await reseedRoommatesForStudent(booking.student_id, allocatedRoom.room_id);
        await syncRoomOccupancy([student.room_id, allocatedRoom.room_id]);
        await refreshPublicRoomAvailability({ force: true });

        booking = await getBookingById(booking.booking_transaction_id);
      }

      const payment = await getPaymentById(paymentId);
      const workflowCompleted =
        booking?.status === "Approved" && booking?.payment_status === "Approved";

      res.json({
        message: workflowCompleted
          ? "Payment approved and room booking completed successfully."
          : "Payment approved successfully.",
        workflowCompleted,
        payment,
        booking,
      });
    })
  );

  // Reject payment
  router.put(
    "/payments/:id/reject",
    asyncHandler(async (req, res) => {
      const paymentId = parsePositiveInt(req.params.id);
      const adminId = parsePositiveInt(req.user?.id);
      const reason = normalizeNullableString(req.body.reason);

      if (!paymentId) {
        res.status(400).json({ message: "A valid payment ID is required." });
        return;
      }

      if (!adminId) {
        res.status(401).json({ message: "Admin authentication is required." });
        return;
      }

      const existingPayment = await queryOne(
        `
          SELECT 
            Payment_id AS payment_id,
            COALESCE(NULLIF(PaymentStatus, ''), Verification_Status, 'Pending') AS payment_status
          FROM Payment 
          WHERE Payment_id = @paymentId
        `,
        (request) => request.input("paymentId", sql.Int, paymentId)
      );

      if (!existingPayment) {
        res.status(404).json({ message: "Payment not found." });
        return;
      }

      // The student already lives in the room, so rejecting only the payment would leave both out of step.
      const booking = await getBookingByPaymentId(paymentId);
      if (booking?.status === "Approved") {
        res.status(409).json({ message: "This payment belongs to a completed room booking and can no longer be rejected." });
        return;
      }

      await executeQuery(
        `
          UPDATE Payment
          SET PaymentStatus = 'Rejected',
              Verification_Status = 'Rejected',
              VerifiedBy = @adminId,
              VerifiedAt = GETDATE(),
              Verified_By_Admin_Id = @adminId,
              Verified_At = GETDATE(),
              Verification_Note = @reason
          WHERE Payment_id = @paymentId
        `,
        (request) =>
          request
            .input("paymentId", sql.Int, paymentId)
            .input("adminId", sql.Int, adminId || null)
            .input("reason", sql.NVarChar(250), reason)
      );

      const payment = await getPaymentById(paymentId);
      res.json({ message: "Payment rejected successfully.", payment });
    })
  );
};

module.exports = registerPaymentRoutes;
