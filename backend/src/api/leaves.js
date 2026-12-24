const sql = require("mssql");
const { APPROVAL_STATUSES } = require("../data/statuses");
const { ensureLeavesTable } = require("../database/leavesTable");
const { executeQuery, insertWithNextId, queryOne, queryRows } = require("../database/query");
const { STUDENT_TABLE } = require("../database/selects");
const { registerRecordRoutes } = require("../utils/records");
const { normalizeString, parseDateValue, parsePositiveInt } = require("../utils/values");

const leaveSelectQuery = `
  SELECT
    l.leave_id AS id,
    l.leave_id AS leave_id,
    l.student_id AS student_id,
    s.Name AS student_name,
    l.from_date AS from_date,
    l.to_date AS to_date,
    l.reason AS reason,
    l.Status AS status
  FROM Leave_Request l
  INNER JOIN ${STUDENT_TABLE} s ON s.Student_id = l.student_id
`;

const withId = (id) => (request) => request.input("id", sql.Int, id);
const withLeave = (leave) => (request) =>
  request
    .input("studentId", sql.Int, leave.studentId)
    .input("fromDate", sql.Date, leave.fromDate)
    .input("toDate", sql.Date, leave.toDate)
    .input("reason", sql.NVarChar(255), leave.reason)
    .input("status", sql.NVarChar(20), leave.status);

const readLeave = (body) => {
  const studentId = parsePositiveInt(body.student_id);
  const fromDate = parseDateValue(body.from_date);
  const toDate = parseDateValue(body.to_date);
  const reason = normalizeString(body.reason);
  const status = normalizeString(body.status || "Pending");

  if (!studentId) return { message: "Please choose a valid student." };
  if (!fromDate || !toDate) return { message: "The first and the last day are required." };
  if (toDate < fromDate) return { message: "The last day cannot be before the first day." };
  if (!reason || reason.length > 255) return { message: "The reason needs 1 to 255 characters." };
  if (!APPROVAL_STATUSES.includes(status)) {
    return { message: `Invalid status. Allowed values: ${APPROVAL_STATUSES.join(", ")}.` };
  }
  return { values: { studentId, fromDate, toDate, reason, status } };
};

const checkStudent = async ({ studentId }) =>
  (await queryOne(`SELECT 1 AS found FROM ${STUDENT_TABLE} WHERE Student_id = @id`, withId(studentId)))
    ? null
    : "The selected student does not exist.";

const registerLeaveRoutes = (router) =>
  registerRecordRoutes(router, "/leaves", {
    label: "leave request",
    ensure: ensureLeavesTable,
    read: readLeave,
    check: checkStudent,
    list: () => queryRows(`${leaveSelectQuery} ORDER BY l.from_date DESC, l.leave_id DESC`),
    find: (id) => queryOne(`${leaveSelectQuery} WHERE l.leave_id = @id`, withId(id)),
    insert: (leave) =>
      insertWithNextId(
        "Leave_Request",
        "leave_id",
        { student_id: "@studentId", from_date: "@fromDate", to_date: "@toDate", reason: "@reason", Status: "@status" },
        withLeave(leave)
      ),
    update: (id, leave) =>
      executeQuery(
        `
          UPDATE Leave_Request
          SET student_id = @studentId, from_date = @fromDate, to_date = @toDate, reason = @reason, Status = @status
          WHERE leave_id = @id
        `,
        (request) => withLeave(leave)(withId(id)(request))
      ),
    remove: (id) => executeQuery("DELETE FROM Leave_Request WHERE leave_id = @id", withId(id)),
  });

module.exports = registerLeaveRoutes;
