const { authenticateToken, authorizeRoles } = require("../middleware/auth");
const { asyncHandler } = require("../utils/asyncHandler");
const { getStudentDashboard } = require("../handlers/studentDashboard");
const { ensureStudentsTable } = require("../database/studentsTable");
const { ensurePublicRoomShowcaseTable } = require("../database/publicRoomsTable");
const { ensureDefaultRoomInventory } = require("../services/roomInventory");
const { refreshPublicRoomAvailability } = require("../services/publicRoomRefresh");
const { parsePositiveInt, normalizeString, normalizeNullableString } = require("../utils/values");
const { queryOne, getNextId, withExplicitPaymentId } = require("../database/query");
const { STUDENT_TABLE } = require("../database/selects");
const sql = require("mssql");
const { getPublicRoomById, getPaymentById, getBookingById } = require("../database/lookups");
const { getPool } = require("../database/pool");
const { getStudentAuthProfileById } = require("../handlers/studentAuth");

const registerStudentBookingRoutes = (router) => {
  router.get(
    "/api/student/dashboard",
    authenticateToken,
    authorizeRoles("Student"),
    asyncHandler(getStudentDashboard)
  );

  router.post(
    "/api/student/bookings/checkout",
    authenticateToken,
    authorizeRoles("Student"),
    asyncHandler(async (req, res) => {
      await ensureStudentsTable();
      await ensurePublicRoomShowcaseTable();
      await ensureDefaultRoomInventory();
      await refreshPublicRoomAvailability();

      const studentId = parsePositiveInt(req.user?.id);
      const showcaseRoomId = parsePositiveInt(
        req.body.showcase_room_id ??
          req.body.showcaseRoomId ??
          req.body.room_id ??
          req.body.roomId
      );
      const requestedAmount = parsePositiveInt(req.body.amount);
      const cardLast4 = normalizeString(req.body.card_last4 ?? req.body.cardLast4)
        .replace(/\D/g, "")
        .slice(-4);
      const cardBrand = normalizeNullableString(req.body.card_brand ?? req.body.cardBrand);

      if (!studentId) {
        res.status(401).json({ message: "Student authentication is required." });
        return;
      }

      if (!showcaseRoomId) {
        res.status(400).json({ message: "A valid room selection is required." });
        return;
      }

      const student = await queryOne(
        `
          SELECT
            Student_id AS student_id,
            Room_id AS room_id,
            Name AS name,
            Email AS email
          FROM ${STUDENT_TABLE}
          WHERE Student_id = @studentId
        `,
        (request) => request.input("studentId", sql.Int, studentId)
      );

      if (!student) {
        res.status(404).json({ message: "Student account not found." });
        return;
      }

      const showcaseRoom = await getPublicRoomById(showcaseRoomId);

      if (!showcaseRoom) {
        res.status(404).json({ message: "Selected room option was not found." });
        return;
      }

      if (!showcaseRoom.is_available) {
        res.status(400).json({
          message:
            "This room option is currently unavailable. Please choose another available room card.",
        });
        return;
      }

      const pendingBooking = await queryOne(
        `
          SELECT TOP 1 sb.Booking_Transaction_id AS booking_id
          FROM Student_Room_Booking sb
          LEFT JOIN Payment p ON p.Payment_id = sb.Payment_id
          WHERE sb.Student_id = @studentId
            AND (
              sb.Status = 'Pending'
              OR COALESCE(NULLIF(p.PaymentStatus, ''), p.Verification_Status, 'Pending') = 'Pending'
            )
        `,
        (request) => request.input("studentId", sql.Int, studentId)
      );

      if (pendingBooking) {
        res.status(409).json({
          message:
            "You already have a pending room booking request. Please wait for admin approval before submitting another one.",
        });
        return;
      }

      const fallbackAmount = Number(showcaseRoom.price_min || showcaseRoom.price_max || 0);
      const amount = requestedAmount || (Number.isFinite(fallbackAmount) ? fallbackAmount : 0);

      if (!amount || amount <= 0) {
        res.status(400).json({ message: "A valid payment amount is required." });
        return;
      }

      const paymentDate = new Date();
      const paymentMonth =
        normalizeString(req.body.month) ||
        paymentDate.toLocaleString("en-US", {
          month: "long",
          year: "numeric",
        });
      const paymentId = await getNextId("Payment", "Payment_id");
      let bookingId = null;

      const pool = await getPool();
      const transaction = new sql.Transaction(pool);
      await transaction.begin();

      try {
        await transaction
          .request()
          .input("paymentId", sql.Int, paymentId)
          .input("studentId", sql.Int, studentId)
          .input("amount", sql.Int, amount)
          .input("paymentDate", sql.Date, paymentDate)
          .input("month", sql.NVarChar(20), paymentMonth)
          .query(withExplicitPaymentId(`
            INSERT INTO Payment (
              Payment_id,
              Student_id,
              Amount,
              Payment_Date,
              [Month],
              PaymentStatus,
              Verification_Status
            )
            VALUES (
              @paymentId,
              @studentId,
              @amount,
              @paymentDate,
              @month,
              'Pending',
              'Pending'
            )
          `));

        const insertBookingResult = await transaction
          .request()
          .input("studentId", sql.Int, studentId)
          .input("showcaseRoomId", sql.Int, showcaseRoom.id)
          .input("paymentId", sql.Int, paymentId)
          .input("amount", sql.Int, amount)
          .input("cardBrand", sql.NVarChar(30), cardBrand)
          .input("cardLast4", sql.NVarChar(4), cardLast4 || null)
          .input("status", sql.NVarChar(20), "Pending")
          .query(`
            INSERT INTO Student_Room_Booking (
              Student_id,
              Showcase_Room_id,
              Payment_id,
              Amount,
              Card_Brand,
              Card_Last4,
              Status
            )
            OUTPUT INSERTED.Booking_Transaction_id AS booking_id
            VALUES (
              @studentId,
              @showcaseRoomId,
              @paymentId,
              @amount,
              @cardBrand,
              @cardLast4,
              @status
            )
          `);

        bookingId = parsePositiveInt(insertBookingResult.recordset?.[0]?.booking_id);

        if (bookingId) {
          await transaction
            .request()
            .input("paymentId", sql.Int, paymentId)
            .input("bookingId", sql.Int, bookingId)
            .query(`
              UPDATE Payment
              SET Booking_Transaction_id = @bookingId
              WHERE Payment_id = @paymentId
            `);
        }

        await transaction.commit();
      } catch (error) {
        try {
          await transaction.rollback();
        } catch (rollbackError) {
          // Ignore rollback errors and surface the original failure.
        }
        throw error;
      }

      const payment = await getPaymentById(paymentId);
      const profile = await getStudentAuthProfileById(studentId);
      const booking = bookingId ? await getBookingById(bookingId) : null;

      res.status(201).json({
        message:
          "Payment request submitted. Booking and payment both need admin approval before completion.",
        bookingStatus: "Pending",
        paymentStatus: "Pending",
        paymentMethod: cardLast4 ? `Card ending in ${cardLast4}` : "Card payment",
        booking,
        room: {
          requested: {
            id: showcaseRoom.id,
            title: showcaseRoom.title,
            category: showcaseRoom.category,
            capacity: showcaseRoom.capacity,
            priceRange: showcaseRoom.price_range,
          },
        },
        payment: {
          ...payment,
          card_last4: cardLast4 || null,
          card_brand: cardBrand || null,
        },
        profile,
        roommateProfiles: [],
      });
    })
  );
};

module.exports = registerStudentBookingRoutes;
