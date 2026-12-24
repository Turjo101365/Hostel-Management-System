const { asyncHandler } = require("../utils/asyncHandler");
const { ensurePublicRoomShowcaseTable } = require("../database/publicRoomsTable");
const { ensureDefaultRoomInventory } = require("../services/roomInventory");
const { refreshPublicRoomAvailability } = require("../services/publicRoomRefresh");
const { normalizeString, parsePositiveInt } = require("../utils/values");
const { PUBLIC_ROOM_CATEGORIES, PUBLIC_ROOM_CATEGORY_LABELS } = require("../data/publicRooms");
const { queryRows, queryOne } = require("../database/query");
const { publicRoomShowcaseSelectQuery } = require("../database/selects");
const sql = require("mssql");
const { getPublicRoomById } = require("../database/lookups");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");
const { ensureStudentsTable } = require("../database/studentsTable");
const { getStudentAuthProfileById } = require("../handlers/studentAuth");

const registerPublicRoomRoutes = (router) => {
  router.get(
    "/api/public/rooms",
    asyncHandler(async (req, res) => {
      await ensurePublicRoomShowcaseTable();
      await ensureDefaultRoomInventory();
      await refreshPublicRoomAvailability();

      const requestedCategory = normalizeString(req.query.category).toLowerCase();
      const hasCategoryFilter = Boolean(requestedCategory);

      if (hasCategoryFilter && !PUBLIC_ROOM_CATEGORIES.includes(requestedCategory)) {
        res.status(400).json({
          message: `Invalid category. Allowed values: ${PUBLIC_ROOM_CATEGORIES.join(", ")}.`,
        });
        return;
      }

      const whereClause = hasCategoryFilter ? "WHERE prs.Category = @category" : "";
      const rows = await queryRows(
        `${publicRoomShowcaseSelectQuery} ${whereClause} ORDER BY prs.Sort_Order, prs.Showcase_Room_id`,
        hasCategoryFilter
          ? (request) => request.input("category", sql.NVarChar(20), requestedCategory)
          : undefined
      );

      res.json({
        categories: PUBLIC_ROOM_CATEGORIES.map((category) => ({
          value: category,
          label: PUBLIC_ROOM_CATEGORY_LABELS[category] || category,
        })),
        rooms: rows,
      });
    })
  );

  router.get(
    "/api/public/rooms/:id",
    asyncHandler(async (req, res) => {
      await ensurePublicRoomShowcaseTable();
      await ensureDefaultRoomInventory();
      await refreshPublicRoomAvailability();

      const roomId = parsePositiveInt(req.params.id);

      if (!roomId) {
        res.status(400).json({ message: "A valid room ID is required." });
        return;
      }

      const room = await getPublicRoomById(roomId);

      if (!room) {
        res.status(404).json({ message: "Room details not found." });
        return;
      }

      res.json(room);
    })
  );

  router.post(
    "/api/public/rooms/:id/book",
    authenticateToken,
    authorizeRoles("Student"),
    asyncHandler(async (req, res) => {
      await ensureStudentsTable();
      await ensurePublicRoomShowcaseTable();

      const roomId = parsePositiveInt(req.params.id);

      if (!roomId) {
        res.status(400).json({ message: "A valid room ID is required." });
        return;
      }

      const room = await getPublicRoomById(roomId);

      if (!room) {
        res.status(404).json({ message: "Room details not found." });
        return;
      }

      if (!room.is_available) {
        res.status(400).json({ message: "This room is currently unavailable." });
        return;
      }

      const studentId = parsePositiveInt(req.user?.id);

      if (!studentId) {
        res.status(401).json({ message: "You need to sign in before booking a room." });
        return;
      }

      const student = await getStudentAuthProfileById(studentId);

      if (!student) {
        res.status(404).json({ message: "Student account not found." });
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
        (request) =>
          request
            .input("studentId", sql.Int, studentId)
      );

      if (pendingBooking) {
        res.status(409).json({
          message:
            "You already have a pending booking request. Please wait for admin approval before selecting another room.",
        });
        return;
      }

      res.json({
        message: "Room selected successfully. Continue to payment to submit your booking request.",
        room: {
          id: room.id,
          title: room.title,
          category: room.category,
        },
        student: {
          id: student.student_id,
          name: student.name,
        },
        nextPath: `/student/payment?roomId=${room.id}`,
      });
    })
  );
};

module.exports = registerPublicRoomRoutes;
