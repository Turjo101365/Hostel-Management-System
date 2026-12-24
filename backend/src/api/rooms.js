const { asyncHandler } = require("../utils/asyncHandler");
const { queryRows, queryOne, getNextId, executeQuery } = require("../database/query");
const { roomSelectQuery } = require("../database/selects");
const { normalizeString, parsePositiveInt } = require("../utils/values");
const sql = require("mssql");
const { getRoomById } = require("../database/lookups");
const { ensureMaintenanceTable } = require("../database/maintenanceTable");
const { getStudentCountForRoom } = require("../services/roomAvailability");

const registerRoomRoutes = (router) => {
  router.get(
    "/rooms",
    asyncHandler(async (req, res) => {
      const rows = await queryRows(`${roomSelectQuery} ORDER BY r.Room_Number`);

      res.json(rows);
    })
  );

  router.post(
    "/rooms",
    asyncHandler(async (req, res) => {
      const roomNumber = normalizeString(req.body.room_number);
      const capacity = parsePositiveInt(req.body.capacity);
      const type = normalizeString(req.body.type);
      const hostelBlockId = parsePositiveInt(
        req.body.hostel_block_id ?? req.body.hostel_block
      );

      if (!roomNumber) {
        res.status(400).json({ message: "Room number is required." });
        return;
      }

      if (!capacity) {
        res.status(400).json({ message: "Capacity must be a positive number." });
        return;
      }

      if (!type) {
        res.status(400).json({ message: "Room type is required." });
        return;
      }

      if (!hostelBlockId) {
        res.status(400).json({ message: "Please choose a valid block." });
        return;
      }

      const block = await queryOne(
        "SELECT Block_id AS block_id FROM Hostel_Block WHERE Block_id = @blockId",
        (request) => request.input("blockId", sql.Int, hostelBlockId)
      );

      if (!block) {
        res.status(400).json({ message: "The selected block does not exist." });
        return;
      }

      const roomId = await getNextId("Room", "Room_id");

      await executeQuery(
        `
          INSERT INTO Room (Room_id, Room_Number, Capacity, Current_Occupancy, Type, Hostel_Block)
          VALUES (@roomId, @roomNumber, @capacity, 0, @type, @hostelBlockId)
        `,
        (request) =>
          request
            .input("roomId", sql.Int, roomId)
            .input("roomNumber", sql.NVarChar(20), roomNumber)
            .input("capacity", sql.Int, capacity)
            .input("type", sql.NVarChar(20), type)
            .input("hostelBlockId", sql.Int, hostelBlockId)
      );

      const room = await getRoomById(roomId);
      res.status(201).json(room);
    })
  );

  router.put(
    "/rooms/:id",
    asyncHandler(async (req, res) => {
      const roomId = parsePositiveInt(req.params.id);
      const roomNumber = normalizeString(req.body.room_number);
      const capacity = parsePositiveInt(req.body.capacity);
      const type = normalizeString(req.body.type);
      const hostelBlockId = parsePositiveInt(
        req.body.hostel_block_id ?? req.body.hostel_block
      );

      if (!roomId) {
        res.status(400).json({ message: "A valid room ID is required." });
        return;
      }

      if (!roomNumber) {
        res.status(400).json({ message: "Room number is required." });
        return;
      }

      if (!capacity) {
        res.status(400).json({ message: "Capacity must be a positive number." });
        return;
      }

      if (!type) {
        res.status(400).json({ message: "Room type is required." });
        return;
      }

      if (!hostelBlockId) {
        res.status(400).json({ message: "Please choose a valid block." });
        return;
      }

      const existingRoom = await queryOne(
        "SELECT Room_id AS room_id FROM Room WHERE Room_id = @roomId",
        (request) => request.input("roomId", sql.Int, roomId)
      );

      if (!existingRoom) {
        res.status(404).json({ message: "Room not found." });
        return;
      }

      const block = await queryOne(
        "SELECT Block_id AS block_id FROM Hostel_Block WHERE Block_id = @blockId",
        (request) => request.input("blockId", sql.Int, hostelBlockId)
      );

      if (!block) {
        res.status(400).json({ message: "The selected block does not exist." });
        return;
      }

      const assignedStudents = await getStudentCountForRoom(roomId);

      if (assignedStudents > capacity) {
        res.status(400).json({
          message: `This room already has ${assignedStudents} student(s). Increase capacity or move students before saving.`,
        });
        return;
      }

      await executeQuery(
        `
          UPDATE Room
          SET Room_Number = @roomNumber,
              Capacity = @capacity,
              Current_Occupancy = @currentOccupancy,
              Type = @type,
              Hostel_Block = @hostelBlockId
          WHERE Room_id = @roomId
        `,
        (request) =>
          request
            .input("roomId", sql.Int, roomId)
            .input("roomNumber", sql.NVarChar(20), roomNumber)
            .input("capacity", sql.Int, capacity)
            .input("currentOccupancy", sql.Int, assignedStudents)
            .input("type", sql.NVarChar(20), type)
            .input("hostelBlockId", sql.Int, hostelBlockId)
      );

      const room = await getRoomById(roomId);
      res.json(room);
    })
  );

  router.delete(
    "/rooms/:id",
    asyncHandler(async (req, res) => {
      const roomId = parsePositiveInt(req.params.id);

      if (!roomId) {
        res.status(400).json({ message: "A valid room ID is required." });
        return;
      }

      const existingRoom = await queryOne(
        "SELECT Room_id AS room_id FROM Room WHERE Room_id = @roomId",
        (request) => request.input("roomId", sql.Int, roomId)
      );

      if (!existingRoom) {
        res.status(404).json({ message: "Room not found." });
        return;
      }

      const assignedStudents = await getStudentCountForRoom(roomId);

      if (assignedStudents > 0) {
        res.status(400).json({
          message: "Move or delete the students assigned to this room before removing it.",
        });
        return;
      }

      await ensureMaintenanceTable();
      await executeQuery(
        "DELETE FROM Maintenance WHERE Room_id = @roomId; DELETE FROM Room WHERE Room_id = @roomId;",
        (request) => request.input("roomId", sql.Int, roomId)
      );

      res.json({ message: "Room deleted successfully." });
    })
  );
};

module.exports = registerRoomRoutes;
