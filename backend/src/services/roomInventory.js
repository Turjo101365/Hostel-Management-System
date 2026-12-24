const sql = require("mssql");
const { parsePositiveInt } = require("../utils/values");
const { executeQuery, queryRows, queryOne, getNextId } = require("../database/query");

const ensureDefaultRoomInventory = async () => {
  const existingRoomCount = await queryOne("SELECT COUNT(*) AS total FROM Room");

  if (Number(existingRoomCount?.total || 0) > 0) {
    return;
  }

  const existingBlocks = await queryRows(
    "SELECT TOP 2 Block_id AS block_id FROM Hostel_Block ORDER BY Block_id"
  );
  const blockIds = existingBlocks
    .map((block) => parsePositiveInt(block?.block_id))
    .filter(Boolean);

  while (blockIds.length < 2) {
    const blockId = await getNextId("Hostel_Block", "Block_id");
    const blockName = blockIds.length === 0 ? "Auto Allocation Block A" : "Auto Allocation Block B";

    await executeQuery(
      `
        INSERT INTO Hostel_Block (Block_id, Block_Name, Total_Rooms)
        VALUES (@blockId, @blockName, 0)
      `,
      (request) =>
        request
          .input("blockId", sql.Int, blockId)
          .input("blockName", sql.NVarChar(100), blockName)
    );

    blockIds.push(blockId);
  }

  const roomTemplates = [
    ...Array.from({ length: 6 }, (_, index) => ({
      roomNumber: `S-${101 + index}`,
      capacity: 1,
      type: "Single",
    })),
    ...Array.from({ length: 6 }, (_, index) => ({
      roomNumber: `D-${201 + index}`,
      capacity: 2,
      type: "Double",
    })),
    ...Array.from({ length: 5 }, (_, index) => ({
      roomNumber: `T-${301 + index}`,
      capacity: 3,
      type: "Triple",
    })),
    ...Array.from({ length: 5 }, (_, index) => ({
      roomNumber: `SH-${401 + index}`,
      capacity: 6,
      type: "Shared",
    })),
  ];

  let nextRoomId = await getNextId("Room", "Room_id");

  for (let index = 0; index < roomTemplates.length; index += 1) {
    const template = roomTemplates[index];
    const targetBlockId = blockIds[index % blockIds.length];

    await executeQuery(
      `
        INSERT INTO Room (Room_id, Room_Number, Capacity, Current_Occupancy, Type, Hostel_Block)
        VALUES (@roomId, @roomNumber, @capacity, 0, @type, @hostelBlockId)
      `,
      (request) =>
        request
          .input("roomId", sql.Int, nextRoomId)
          .input("roomNumber", sql.NVarChar(20), template.roomNumber)
          .input("capacity", sql.Int, template.capacity)
          .input("type", sql.NVarChar(20), template.type)
          .input("hostelBlockId", sql.Int, targetBlockId)
    );

    nextRoomId += 1;
  }

  for (const blockId of blockIds) {
    const blockRoomTotal = await queryOne(
      "SELECT COUNT(*) AS total FROM Room WHERE Hostel_Block = @blockId",
      (request) => request.input("blockId", sql.Int, blockId)
    );

    await executeQuery(
      `
        UPDATE Hostel_Block
        SET Total_Rooms = @totalRooms
        WHERE Block_id = @blockId
      `,
      (request) =>
        request
          .input("blockId", sql.Int, blockId)
          .input("totalRooms", sql.Int, Number(blockRoomTotal?.total || 0))
    );
  }
};

module.exports = {
  ensureDefaultRoomInventory,
};
