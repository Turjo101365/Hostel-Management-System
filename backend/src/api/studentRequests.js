const sql = require("mssql");
const { ensureLeavesTable } = require("../database/leavesTable");
const { ensureMaintenanceTable } = require("../database/maintenanceTable");
const { executeQuery, insertWithNextId, queryOne, queryRows } = require("../database/query");
const { STUDENT_TABLE } = require("../database/selects");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");
const { asyncHandler } = require("../utils/asyncHandler");
const { normalizeString, parseDateValue, parsePositiveInt } = require("../utils/values");

const MAX_ISSUE_LENGTH = 100;
const MAX_REASON_LENGTH = 255;

const today = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
};

const withId = (id) => (request) => request.input("id", sql.Int, id);

const studentOnly = (ensure) => [
  authenticateToken,
  authorizeRoles("Student"),
  asyncHandler(async (req, res, next) => {
    await ensure();
    req.studentId = parsePositiveInt(req.user?.id);
    next();
  }),
];

const getRoomOf = (studentId) =>
  queryOne(
    `
      SELECT r.Room_id AS room_id, r.Room_Number AS room_number
      FROM ${STUDENT_TABLE} s
      INNER JOIN Room r ON r.Room_id = s.Room_id
      WHERE s.Student_id = @id
    `,
    withId(studentId)
  );

const getRepairsOf = (roomId) =>
  queryRows(
    `
      SELECT Request_id AS id, Issue_type AS issue_type, Date_Reported AS date_reported, Status AS status
      FROM Maintenance
      WHERE Room_id = @id
      ORDER BY CASE WHEN Status = 'Completed' THEN 1 ELSE 0 END, Date_Reported DESC, Request_id DESC
    `,
    withId(roomId)
  );

// Repairs belong to a room: everyone who lives in it sees them.
const registerStudentRepairRoutes = (router) => {
  const student = studentOnly(ensureMaintenanceTable);

  router.get(
    "/api/student/repairs",
    student,
    asyncHandler(async (req, res) => {
      const room = await getRoomOf(req.studentId);
      res.json({ room, repairs: room ? await getRepairsOf(room.room_id) : [] });
    })
  );

  router.post(
    "/api/student/repairs",
    student,
    asyncHandler(async (req, res) => {
      const issueType = normalizeString(req.body?.issue_type);

      if (issueType.length < 3 || issueType.length > MAX_ISSUE_LENGTH) {
        res.status(400).json({ message: `Please say what is broken in 3 to ${MAX_ISSUE_LENGTH} characters.` });
        return;
      }

      const room = await getRoomOf(req.studentId);

      if (!room) {
        res.status(409).json({ message: "You need a room before you can report a repair." });
        return;
      }

      const repairs = await getRepairsOf(room.room_id);
      const isKnown = repairs.some(
        (repair) => repair.status !== "Completed" && repair.issue_type.toLowerCase() === issueType.toLowerCase()
      );

      if (isKnown) {
        res.status(409).json({ message: "This was already reported for your room and is still open." });
        return;
      }

      const id = await insertWithNextId(
        "Maintenance",
        "Request_id",
        { Room_id: "@roomId", Issue_type: "@issueType", Date_Reported: "@dateReported", Status: "'Pending'" },
        (request) =>
          request
            .input("roomId", sql.Int, room.room_id)
            .input("issueType", sql.NVarChar(MAX_ISSUE_LENGTH), issueType)
            .input("dateReported", sql.Date, today())
      );

      res.status(201).json((await getRepairsOf(room.room_id)).find((repair) => repair.id === id));
    })
  );
};

const getLeavesOf = (studentId) =>
  queryRows(
    `
      SELECT leave_id AS id, from_date, to_date, reason, Status AS status
      FROM Leave_Request
      WHERE student_id = @id
      ORDER BY from_date DESC, leave_id DESC
    `,
    withId(studentId)
  );

const readLeave = (body) => {
  const fromDate = parseDateValue(body?.from_date);
  const toDate = parseDateValue(body?.to_date);
  const reason = normalizeString(body?.reason);

  if (!fromDate || !toDate) return { message: "The first and the last day are required." };
  if (toDate < fromDate) return { message: "The last day cannot be before the first day." };
  if (fromDate < today()) return { message: "The leave cannot start in the past." };
  if (reason.length < 3 || reason.length > MAX_REASON_LENGTH) {
    return { message: `Please give a reason of 3 to ${MAX_REASON_LENGTH} characters.` };
  }
  return { fromDate, toDate, reason };
};

const registerStudentLeaveRoutes = (router) => {
  const student = studentOnly(ensureLeavesTable);

  router.get(
    "/api/student/leaves",
    student,
    asyncHandler(async (req, res) => res.json({ leaves: await getLeavesOf(req.studentId) }))
  );

  router.post(
    "/api/student/leaves",
    student,
    asyncHandler(async (req, res) => {
      const { message, fromDate, toDate, reason } = readLeave(req.body);

      if (message) {
        res.status(400).json({ message });
        return;
      }

      const overlaps = (await getLeavesOf(req.studentId)).some(
        (leave) => leave.status !== "Rejected" && leave.from_date <= toDate && leave.to_date >= fromDate
      );

      if (overlaps) {
        res.status(409).json({ message: "You already asked for leave on some of these days." });
        return;
      }

      const id = await insertWithNextId(
        "Leave_Request",
        "leave_id",
        { student_id: "@studentId", from_date: "@fromDate", to_date: "@toDate", reason: "@reason", Status: "'Pending'" },
        (request) =>
          request
            .input("studentId", sql.Int, req.studentId)
            .input("fromDate", sql.Date, fromDate)
            .input("toDate", sql.Date, toDate)
            .input("reason", sql.NVarChar(MAX_REASON_LENGTH), reason)
      );

      res.status(201).json((await getLeavesOf(req.studentId)).find((leave) => leave.id === id));
    })
  );

  router.delete(
    "/api/student/leaves/:id",
    student,
    asyncHandler(async (req, res) => {
      const id = parsePositiveInt(req.params.id);

      if (!id) {
        res.status(400).json({ message: "A valid leave request ID is required." });
        return;
      }

      // One statement, so an answer that arrives at the same moment is never lost.
      const result = await executeQuery(
        "DELETE FROM Leave_Request WHERE leave_id = @id AND student_id = @studentId AND Status = 'Pending'",
        (request) => withId(id)(request).input("studentId", sql.Int, req.studentId)
      );

      if (result.rowsAffected[0] === 0) {
        res.status(404).json({ message: "You have no waiting leave request with this number." });
        return;
      }

      res.json({ message: "The leave request was withdrawn." });
    })
  );
};

module.exports = {
  registerStudentRepairRoutes,
  registerStudentLeaveRoutes,
};
