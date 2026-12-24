const sql = require("mssql");
const { randomInt } = require("../utils/random");
const { buildRandomRoommateName } = require("../data/roommateNames");
const { executeQuery, queryOne } = require("../database/query");
const { getRoommateProfilesByStudentId } = require("../database/lookups");

const reseedRoommatesForStudent = async (studentId, roomId) => {
  if (!studentId) {
    return [];
  }

  await executeQuery(
    `
      DELETE FROM Student_Roommate_Profile
      WHERE Student_id = @studentId
    `,
    (request) => request.input("studentId", sql.Int, studentId)
  );

  if (!roomId) {
    return [];
  }

  const room = await queryOne(
    `
      SELECT
        Room_id AS room_id,
        Capacity AS capacity
      FROM Room
      WHERE Room_id = @roomId
    `,
    (request) => request.input("roomId", sql.Int, roomId)
  );

  const capacity = Number(room?.capacity || 0);

  if (capacity <= 1) {
    return [];
  }

  const roommateCount = randomInt(1, Math.max(capacity - 1, 1));

  for (let index = 0; index < roommateCount; index += 1) {
    await executeQuery(
      `
        INSERT INTO Student_Roommate_Profile (Student_id, Room_id, Roommate_Name)
        VALUES (@studentId, @roomId, @roommateName)
      `,
      (request) =>
        request
          .input("studentId", sql.Int, studentId)
          .input("roomId", sql.Int, roomId)
          .input("roommateName", sql.NVarChar(120), buildRandomRoommateName(index))
    );
  }

  return getRoommateProfilesByStudentId(studentId);
};

module.exports = {
  reseedRoommatesForStudent,
};
