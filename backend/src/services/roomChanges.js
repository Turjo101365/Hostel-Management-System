const sql = require("mssql");
const { PUBLIC_ROOM_CATEGORIES } = require("../data/publicRooms");
const { getPool } = require("../database/pool");
const { queryOne, queryRows } = require("../database/query");
const { STUDENT_TABLE } = require("../database/selects");
const { refreshPublicRoomAvailability } = require("./publicRoomRefresh");
const { syncRoomOccupancy } = require("./roomAvailability");
const { reseedRoommatesForStudent } = require("./roommates");

const ROOM_CHANGE_STATUSES = ["Pending", "Approved", "Rejected", "Cancelled"];
const MAX_REASON_LENGTH = 300;
const MAX_NOTE_LENGTH = 250;

const getCategoryForCapacity = (capacity) =>
  Number(capacity) >= 4 ? "shared" : ["single", "double", "triple"][Number(capacity) - 1] || null;

const roomChangeSelectQuery = `
  SELECT
    rc.Request_id AS id,
    rc.Student_id AS student_id,
    s.Name AS student_name,
    s.Email AS student_email,
    s.Room_id AS current_room_id,
    r.Room_Number AS current_room_number,
    rc.From_Room_Number AS from_room_number,
    rc.Wanted_Category AS wanted_category,
    rc.Reason AS reason,
    rc.Status AS status,
    rc.Given_Room_Number AS given_room_number,
    rc.Admin_Note AS admin_note,
    rc.Decided_At AS decided_at,
    rc.Created_At AS created_at
  FROM Room_Change_Request rc
  INNER JOIN ${STUDENT_TABLE} s ON s.Student_id = rc.Student_id
  LEFT JOIN Room r ON r.Room_id = s.Room_id
`;

const getRoomChangeById = (requestId) =>
  queryOne(`${roomChangeSelectQuery} WHERE rc.Request_id = @requestId`, (request) =>
    request.input("requestId", sql.Int, requestId)
  );

const getRoomChanges = ({ studentId = null, status = null } = {}) =>
  queryRows(
    `
      ${roomChangeSelectQuery}
      WHERE (@studentId IS NULL OR rc.Student_id = @studentId)
        AND (@status IS NULL OR rc.Status = @status)
      ORDER BY CASE WHEN rc.Status = 'Pending' THEN 0 ELSE 1 END, rc.Created_At DESC, rc.Request_id DESC
    `,
    (request) =>
      request.input("studentId", sql.Int, studentId).input("status", sql.NVarChar(20), status)
  );

// Rooms with a free bed, the emptiest first. Counts the students themselves.
const getRoomsWithFreeBeds = async () => {
  const rooms = await queryRows(`
    SELECT
      r.Room_id AS room_id,
      r.Room_Number AS room_number,
      r.Capacity AS capacity,
      hb.Block_Name AS block_name,
      r.Capacity - COUNT(s.Student_id) AS free_beds
    FROM Room r
    LEFT JOIN Hostel_Block hb ON hb.Block_id = r.Hostel_Block
    LEFT JOIN ${STUDENT_TABLE} s ON s.Room_id = r.Room_id
    GROUP BY r.Room_id, r.Room_Number, r.Capacity, hb.Block_Name
    HAVING COUNT(s.Student_id) < r.Capacity
    ORDER BY COUNT(s.Student_id), r.Room_Number
  `);

  return rooms.map((room) => ({ ...room, category: getCategoryForCapacity(room.capacity) }));
};

const countFreeBedsByCategory = (rooms, currentRoomId) =>
  PUBLIC_ROOM_CATEGORIES.map((category) => ({
    category,
    free_beds: rooms
      .filter((room) => room.category === category && room.room_id !== currentRoomId)
      .reduce((total, room) => total + room.free_beds, 0),
  }));

// A result the caller can show to the user: { error: { status, message } }.
const refuse = (status, message) => ({ error: { status, message } });

const isDuplicateKeyError = (error) => error?.number === 2601 || error?.number === 2627;

const createRoomChange = async ({ studentId, category, reason }) => {
  const student = await queryOne(
    `
      SELECT r.Room_Number AS room_number
      FROM ${STUDENT_TABLE} s
      LEFT JOIN Room r ON r.Room_id = s.Room_id
      WHERE s.Student_id = @studentId
    `,
    (request) => request.input("studentId", sql.Int, studentId)
  );

  if (!student) return refuse(404, "Student account not found.");
  if (!student.room_number) {
    return refuse(409, "You do not have a room yet. Book a room first, then you can ask for another one.");
  }

  try {
    const created = await queryOne(
      `
        INSERT INTO Room_Change_Request (Student_id, From_Room_Number, Wanted_Category, Reason)
        OUTPUT INSERTED.Request_id AS id
        VALUES (@studentId, @fromRoom, @category, @reason)
      `,
      (request) =>
        request
          .input("studentId", sql.Int, studentId)
          .input("fromRoom", sql.NVarChar(20), student.room_number)
          .input("category", sql.NVarChar(20), category)
          .input("reason", sql.NVarChar(MAX_REASON_LENGTH), reason)
    );
    return { request: await getRoomChangeById(created.id) };
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return refuse(409, "You already have an open room change request.");
    }
    throw error;
  }
};

// Moves a request out of Pending. Only one caller can win, so a request that was
// cancelled or decided a moment ago is never decided twice.
const closeRequest = async (request, { requestId, status, roomNumber = null, note = null, adminId = null }) => {
  const result = await request
    .input("requestId", sql.Int, requestId)
    .input("status", sql.NVarChar(20), status)
    .input("roomNumber", sql.NVarChar(20), roomNumber)
    .input("note", sql.NVarChar(MAX_NOTE_LENGTH), note)
    .input("adminId", sql.Int, adminId)
    .query(`
      UPDATE Room_Change_Request
      SET Status = @status,
          Given_Room_Number = @roomNumber,
          Admin_Note = @note,
          Decided_By = @adminId,
          Decided_At = GETDATE()
      WHERE Request_id = @requestId AND Status = 'Pending'
    `);
  return result.rowsAffected[0] === 1;
};

const cancelRoomChange = async ({ requestId, studentId }) => {
  const existing = await getRoomChangeById(requestId);
  if (!existing || existing.student_id !== studentId) return refuse(404, "Room change request not found.");

  const pool = await getPool();
  const closed = await closeRequest(pool.request(), { requestId, status: "Cancelled" });
  if (!closed) return refuse(409, "This request has already been answered.");
  return { request: await getRoomChangeById(requestId) };
};

const rejectRoomChange = async ({ requestId, note, adminId }) => {
  if (!(await getRoomChangeById(requestId))) return refuse(404, "Room change request not found.");

  const pool = await getPool();
  const closed = await closeRequest(pool.request(), { requestId, status: "Rejected", note, adminId });
  if (!closed) return refuse(409, "This request has already been answered.");
  return { request: await getRoomChangeById(requestId) };
};

const approveRoomChange = async ({ requestId, roomId, note, adminId }) => {
  const existing = await getRoomChangeById(requestId);
  if (!existing) return refuse(404, "Room change request not found.");
  if (existing.status !== "Pending") return refuse(409, "This request has already been answered.");
  if (!existing.current_room_id) return refuse(409, "This student no longer has a room.");
  if (roomId === existing.current_room_id) return refuse(400, "The student already lives in this room.");

  const choices = (await getRoomsWithFreeBeds()).filter((room) => room.room_id !== existing.current_room_id);
  const room = roomId
    ? choices.find((choice) => choice.room_id === roomId)
    : choices.find((choice) => choice.category === existing.wanted_category);

  if (!room) {
    return refuse(
      409,
      roomId
        ? "This room has no free bed. Please choose another one."
        : `No ${existing.wanted_category} room has a free bed right now.`
    );
  }

  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  let refusal = null;
  try {
    // Holding the room row makes two approvals for the last bed wait for each other.
    const beds = await transaction.request().input("roomId", sql.Int, room.room_id).query(`
      SELECT
        r.Capacity AS capacity,
        (SELECT COUNT(*) FROM ${STUDENT_TABLE} s WHERE s.Room_id = r.Room_id) AS taken
      FROM Room r WITH (UPDLOCK, HOLDLOCK)
      WHERE r.Room_id = @roomId
    `);
    const { capacity = 0, taken = 0 } = beds.recordset[0] || {};

    if (taken >= capacity) {
      refusal = refuse(409, "The last free bed in this room was just taken. Please choose another one.");
    } else if (
      !(await closeRequest(transaction.request(), {
        requestId,
        status: "Approved",
        roomNumber: room.room_number,
        note,
        adminId,
      }))
    ) {
      refusal = refuse(409, "This request has already been answered.");
    } else {
      await transaction
        .request()
        .input("studentId", sql.Int, existing.student_id)
        .input("roomId", sql.Int, room.room_id)
        .query(`UPDATE ${STUDENT_TABLE} SET Room_id = @roomId WHERE Student_id = @studentId`);
    }

    await (refusal ? transaction.rollback() : transaction.commit());
  } catch (error) {
    await transaction.rollback().catch(() => {});
    throw error;
  }

  if (refusal) return refusal;

  await reseedRoommatesForStudent(existing.student_id, room.room_id);
  await syncRoomOccupancy([existing.current_room_id, room.room_id]);
  await refreshPublicRoomAvailability({ force: true });

  return { request: await getRoomChangeById(requestId) };
};

module.exports = {
  ROOM_CHANGE_STATUSES,
  MAX_REASON_LENGTH,
  MAX_NOTE_LENGTH,
  getCategoryForCapacity,
  getRoomChanges,
  getRoomsWithFreeBeds,
  countFreeBedsByCategory,
  createRoomChange,
  cancelRoomChange,
  rejectRoomChange,
  approveRoomChange,
};
