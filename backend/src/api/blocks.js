const { asyncHandler } = require("../utils/asyncHandler");
const { queryRows, getNextId, executeQuery, queryOne } = require("../database/query");
const { blockSelectQuery } = require("../database/selects");
const { normalizeString, parseNonNegativeInt, parsePositiveInt } = require("../utils/values");
const sql = require("mssql");
const { getBlockById } = require("../database/lookups");

const registerBlockRoutes = (router) => {
  router.get(
    "/blocks",
    asyncHandler(async (req, res) => {
      const rows = await queryRows(`${blockSelectQuery} ORDER BY hb.Block_id`);

      res.json(rows);
    })
  );

  router.post(
    "/blocks",
    asyncHandler(async (req, res) => {
      const blockName = normalizeString(req.body.block_name);
      const totalRooms = parseNonNegativeInt(req.body.total_rooms);

      if (!blockName) {
        res.status(400).json({ message: "Block name is required." });
        return;
      }

      if (totalRooms === null) {
        res.status(400).json({ message: "Total rooms must be zero or more." });
        return;
      }

      const blockId = await getNextId("Hostel_Block", "Block_id");

      await executeQuery(
        `
          INSERT INTO Hostel_Block (Block_id, Block_Name, Total_Rooms)
          VALUES (@blockId, @blockName, @totalRooms)
        `,
        (request) =>
          request
            .input("blockId", sql.Int, blockId)
            .input("blockName", sql.NVarChar(50), blockName)
            .input("totalRooms", sql.Int, totalRooms)
      );

      const block = await getBlockById(blockId);
      res.status(201).json(block);
    })
  );

  router.put(
    "/blocks/:id",
    asyncHandler(async (req, res) => {
      const blockId = parsePositiveInt(req.params.id);
      const blockName = normalizeString(req.body.block_name);
      const totalRooms = parseNonNegativeInt(req.body.total_rooms);

      if (!blockId) {
        res.status(400).json({ message: "A valid block ID is required." });
        return;
      }

      if (!blockName) {
        res.status(400).json({ message: "Block name is required." });
        return;
      }

      if (totalRooms === null) {
        res.status(400).json({ message: "Total rooms must be zero or more." });
        return;
      }

      const existingBlock = await queryOne(
        "SELECT Block_id AS block_id FROM Hostel_Block WHERE Block_id = @blockId",
        (request) => request.input("blockId", sql.Int, blockId)
      );

      if (!existingBlock) {
        res.status(404).json({ message: "Block not found." });
        return;
      }

      await executeQuery(
        `
          UPDATE Hostel_Block
          SET Block_Name = @blockName,
              Total_Rooms = @totalRooms
          WHERE Block_id = @blockId
        `,
        (request) =>
          request
            .input("blockId", sql.Int, blockId)
            .input("blockName", sql.NVarChar(50), blockName)
            .input("totalRooms", sql.Int, totalRooms)
      );

      const block = await getBlockById(blockId);
      res.json(block);
    })
  );

  router.delete(
    "/blocks/:id",
    asyncHandler(async (req, res) => {
      const blockId = parsePositiveInt(req.params.id);

      if (!blockId) {
        res.status(400).json({ message: "A valid block ID is required." });
        return;
      }

      const existingBlock = await queryOne(
        "SELECT Block_id AS block_id FROM Hostel_Block WHERE Block_id = @blockId",
        (request) => request.input("blockId", sql.Int, blockId)
      );

      if (!existingBlock) {
        res.status(404).json({ message: "Block not found." });
        return;
      }

      const linkedRooms = await queryOne(
        "SELECT COUNT(*) AS total FROM Room WHERE Hostel_Block = @blockId",
        (request) => request.input("blockId", sql.Int, blockId)
      );

      if (Number(linkedRooms?.total || 0) > 0) {
        res.status(400).json({
          message: "Move or delete the rooms in this block before removing it.",
        });
        return;
      }

      await executeQuery("DELETE FROM Hostel_Block WHERE Block_id = @blockId", (request) =>
        request.input("blockId", sql.Int, blockId)
      );

      res.json({ message: "Block deleted successfully." });
    })
  );
};

module.exports = registerBlockRoutes;
