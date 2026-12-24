const sql = require("mssql");
const { executeQuery, queryOne } = require("../database/query");
const { STUDENT_TABLE } = require("../database/selects");
const { normalizeString } = require("../utils/values");

const getRoomAvailability = (roomId, excludedStudentId = null) => {
  const exclusionClause = excludedStudentId
    ? "AND s.Student_id <> @excludedStudentId"
    : "";

  return queryOne(
    `
      SELECT
        r.Room_id AS room_id,
        r.Capacity AS capacity,
        (
          SELECT COUNT(*)
          FROM ${STUDENT_TABLE} s
          WHERE s.Room_id = r.Room_id ${exclusionClause}
        ) AS current_occupancy
      FROM Room r
      WHERE r.Room_id = @roomId
    `,
    (request) => {
      request.input("roomId", sql.Int, roomId);

      if (excludedStudentId) {
        request.input("excludedStudentId", sql.Int, excludedStudentId);
      }

      return request;
    }
  );
};

const getStudentCountForRoom = async (roomId) => {
  const row = await queryOne(
    `SELECT COUNT(*) AS total FROM ${STUDENT_TABLE} WHERE Room_id = @roomId`,
    (request) => request.input("roomId", sql.Int, roomId)
  );

  return Number(row?.total || 0);
};

const getPreferredAvailableRoomForCategory = async (category) => {
  const normalizedCategory = normalizeString(category).toLowerCase();
  const capacityRuleByCategory = {
    single: { operator: "=", value: 1 },
    double: { operator: "=", value: 2 },
    triple: { operator: "=", value: 3 },
    shared: { operator: ">=", value: 4 },
  };
  const keywordByCategory = {
    single: "%single%",
    double: "%double%",
    triple: "%triple%",
    shared: "%shared%",
  };
  const capacityRule = capacityRuleByCategory[normalizedCategory];
  const keywordPattern = keywordByCategory[normalizedCategory];

  if (capacityRule) {
    const roomByCapacity = await queryOne(
      `
        SELECT TOP 1
          r.Room_id AS room_id,
          r.Room_Number AS room_number,
          r.Type AS room_type,
          r.Capacity AS capacity,
          r.Current_Occupancy AS current_occupancy,
          hb.Block_Name AS block_name
        FROM Room r
        LEFT JOIN Hostel_Block hb ON hb.Block_id = r.Hostel_Block
        WHERE r.Current_Occupancy < r.Capacity
          AND r.Capacity ${capacityRule.operator} @capacity
        ORDER BY r.Current_Occupancy ASC, r.Capacity ASC, r.Room_Number ASC
      `,
      (request) => request.input("capacity", sql.Int, capacityRule.value)
    );

    if (roomByCapacity) {
      return roomByCapacity;
    }
  }

  if (keywordPattern) {
    const roomByType = await queryOne(
      `
        SELECT TOP 1
          r.Room_id AS room_id,
          r.Room_Number AS room_number,
          r.Type AS room_type,
          r.Capacity AS capacity,
          r.Current_Occupancy AS current_occupancy,
          hb.Block_Name AS block_name
        FROM Room r
        LEFT JOIN Hostel_Block hb ON hb.Block_id = r.Hostel_Block
        WHERE r.Current_Occupancy < r.Capacity
          AND LOWER(ISNULL(r.Type, '')) LIKE @typePattern
        ORDER BY r.Current_Occupancy ASC, r.Capacity ASC, r.Room_Number ASC
      `,
      (request) => request.input("typePattern", sql.NVarChar(40), keywordPattern)
    );

    if (roomByType) {
      return roomByType;
    }
  }

  return queryOne(
    `
      SELECT TOP 1
        r.Room_id AS room_id,
        r.Room_Number AS room_number,
        r.Type AS room_type,
        r.Capacity AS capacity,
        r.Current_Occupancy AS current_occupancy,
        hb.Block_Name AS block_name
      FROM Room r
      LEFT JOIN Hostel_Block hb ON hb.Block_id = r.Hostel_Block
      WHERE r.Current_Occupancy < r.Capacity
      ORDER BY r.Current_Occupancy ASC, r.Capacity ASC, r.Room_Number ASC
    `
  );
};

const getAvailablePhysicalRoomCountForCategory = async (category) => {
  const normalizedCategory = normalizeString(category).toLowerCase();
  const categoryRuleByName = {
    single: { operator: "=", capacity: 1, typePattern: "%single%" },
    double: { operator: "=", capacity: 2, typePattern: "%double%" },
    triple: { operator: "=", capacity: 3, typePattern: "%triple%" },
    shared: { operator: ">=", capacity: 4, typePattern: "%shared%" },
  };
  const rule = categoryRuleByName[normalizedCategory];

  if (!rule) {
    return 0;
  }

  const row = await queryOne(
    `
      SELECT COUNT(*) AS total
      FROM Room r
      WHERE r.Current_Occupancy < r.Capacity
        AND (
          r.Capacity ${rule.operator} @capacity
          OR LOWER(ISNULL(r.Type, '')) LIKE @typePattern
        )
    `,
    (request) =>
      request
        .input("capacity", sql.Int, rule.capacity)
        .input("typePattern", sql.NVarChar(40), rule.typePattern)
  );

  return Number(row?.total || 0);
};

const syncRoomOccupancy = async (roomIds = []) => {
  const uniqueRoomIds = [...new Set(roomIds.filter(Boolean))];

  for (const roomId of uniqueRoomIds) {
    await executeQuery(
      `
        UPDATE Room
        SET Current_Occupancy = (
          SELECT COUNT(*)
          FROM ${STUDENT_TABLE}
          WHERE Room_id = @roomId
        )
        WHERE Room_id = @roomId
      `,
      (request) => request.input("roomId", sql.Int, roomId)
    );
  }
};

module.exports = {
  getRoomAvailability,
  getStudentCountForRoom,
  getPreferredAvailableRoomForCategory,
  getAvailablePhysicalRoomCountForCategory,
  syncRoomOccupancy,
};
