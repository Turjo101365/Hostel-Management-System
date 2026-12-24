const sql = require("mssql");
const { ensureMaintenanceTable } = require("../database/maintenanceTable");
const { executeQuery, insertWithNextId, queryOne, queryRows } = require("../database/query");
const { registerRecordRoutes } = require("../utils/records");
const { normalizeString, parseDateValue, parsePositiveInt } = require("../utils/values");

const MAINTENANCE_STATUSES = ["Pending", "In Progress", "Completed"];

const maintenanceSelectQuery = `
  SELECT
    m.Request_id AS id,
    m.Request_id AS request_id,
    m.Room_id AS room_id,
    r.Room_Number AS room_number,
    m.Issue_type AS issue_type,
    m.Date_Reported AS date_reported,
    m.Status AS status
  FROM Maintenance m
  INNER JOIN Room r ON r.Room_id = m.Room_id
`;

const withId = (id) => (request) => request.input("id", sql.Int, id);
const withRepair = (repair) => (request) =>
  request
    .input("roomId", sql.Int, repair.roomId)
    .input("issueType", sql.NVarChar(100), repair.issueType)
    .input("dateReported", sql.Date, repair.dateReported)
    .input("status", sql.NVarChar(20), repair.status);

const readRepair = (body) => {
  const roomId = parsePositiveInt(body.room_id);
  const issueType = normalizeString(body.issue_type);
  const dateReported = parseDateValue(body.date_reported);
  const status = normalizeString(body.status || "Pending");

  if (!roomId) return { message: "Please choose a valid room." };
  if (!issueType || issueType.length > 100) return { message: "The issue needs 1 to 100 characters." };
  if (!dateReported) return { message: "The day it was reported is required." };
  if (!MAINTENANCE_STATUSES.includes(status)) {
    return { message: `Invalid status. Allowed values: ${MAINTENANCE_STATUSES.join(", ")}.` };
  }
  return { values: { roomId, issueType, dateReported, status } };
};

const checkRoom = async ({ roomId }) =>
  (await queryOne("SELECT 1 AS found FROM Room WHERE Room_id = @id", withId(roomId)))
    ? null
    : "The selected room does not exist.";

const registerMaintenanceRoutes = (router) =>
  registerRecordRoutes(router, "/maintenance", {
    label: "repair request",
    ensure: ensureMaintenanceTable,
    read: readRepair,
    check: checkRoom,
    list: () => queryRows(`${maintenanceSelectQuery} ORDER BY m.Date_Reported DESC, m.Request_id DESC`),
    find: (id) => queryOne(`${maintenanceSelectQuery} WHERE m.Request_id = @id`, withId(id)),
    insert: (repair) =>
      insertWithNextId(
        "Maintenance",
        "Request_id",
        { Room_id: "@roomId", Issue_type: "@issueType", Date_Reported: "@dateReported", Status: "@status" },
        withRepair(repair)
      ),
    update: (id, repair) =>
      executeQuery(
        `
          UPDATE Maintenance
          SET Room_id = @roomId, Issue_type = @issueType, Date_Reported = @dateReported, Status = @status
          WHERE Request_id = @id
        `,
        (request) => withRepair(repair)(withId(id)(request))
      ),
    remove: (id) => executeQuery("DELETE FROM Maintenance WHERE Request_id = @id", withId(id)),
  });

module.exports = registerMaintenanceRoutes;
