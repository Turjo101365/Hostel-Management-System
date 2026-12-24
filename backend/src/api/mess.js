const { asyncHandler } = require("../utils/asyncHandler");
const { queryRows, executeQuery } = require("../database/query");
const { messSelectQuery } = require("../database/selects");
const { DAY_ORDER_CASE, DAY_ORDER } = require("../data/statuses");
const { normalizeString, normalizeNullableString, isAllowedValue } = require("../utils/values");
const { getMessDayById } = require("../database/lookups");
const { replaceMessMealsForDay } = require("../services/messMenu");
const sql = require("mssql");

const registerMessRoutes = (router) => {
  router.get(
    "/mess",
    asyncHandler(async (req, res) => {
      const rows = await queryRows(`${messSelectQuery} ORDER BY ${DAY_ORDER_CASE}`);

      res.json(rows);
    })
  );

  router.post(
    "/mess",
    asyncHandler(async (req, res) => {
      const day = normalizeString(req.body.day);
      const breakfast = normalizeNullableString(req.body.breakfast);
      const lunch = normalizeNullableString(req.body.lunch);
      const dinner = normalizeNullableString(req.body.dinner);

      if (!isAllowedValue(day, DAY_ORDER)) {
        res.status(400).json({ message: "Please choose a valid day of the week." });
        return;
      }

      if (!breakfast && !lunch && !dinner) {
        res.status(400).json({ message: "Add at least one meal item before saving the menu." });
        return;
      }

      const existingDay = await getMessDayById(day);

      if (existingDay) {
        res.status(400).json({ message: "That day already exists in the mess menu. Edit it instead." });
        return;
      }

      await replaceMessMealsForDay(day, { breakfast, lunch, dinner });

      const messDay = await getMessDayById(day);
      res.status(201).json(messDay);
    })
  );

  router.put(
    "/mess/:dayId",
    asyncHandler(async (req, res) => {
      const currentDay = normalizeString(req.params.dayId);
      const nextDay = normalizeString(req.body.day || req.params.dayId);
      const breakfast = normalizeNullableString(req.body.breakfast);
      const lunch = normalizeNullableString(req.body.lunch);
      const dinner = normalizeNullableString(req.body.dinner);

      if (!isAllowedValue(currentDay, DAY_ORDER)) {
        res.status(400).json({ message: "A valid current day is required." });
        return;
      }

      if (!isAllowedValue(nextDay, DAY_ORDER)) {
        res.status(400).json({ message: "Please choose a valid day of the week." });
        return;
      }

      if (!breakfast && !lunch && !dinner) {
        res.status(400).json({ message: "Add at least one meal item before saving the menu." });
        return;
      }

      const existingDay = await getMessDayById(currentDay);

      if (!existingDay) {
        res.status(404).json({ message: "Mess menu entry not found." });
        return;
      }

      if (nextDay !== currentDay) {
        const conflictingDay = await getMessDayById(nextDay);

        if (conflictingDay) {
          res.status(400).json({ message: "That day already exists in the mess menu." });
          return;
        }

        await executeQuery(
          "DELETE FROM Mess_Menu WHERE [Day] = @day",
          (request) => request.input("day", sql.NVarChar(20), currentDay)
        );
      }

      await replaceMessMealsForDay(nextDay, { breakfast, lunch, dinner });

      const messDay = await getMessDayById(nextDay);
      res.json(messDay);
    })
  );

  router.delete(
    "/mess/:dayId",
    asyncHandler(async (req, res) => {
      const day = normalizeString(req.params.dayId);

      if (!isAllowedValue(day, DAY_ORDER)) {
        res.status(400).json({ message: "A valid day is required." });
        return;
      }

      const existingDay = await getMessDayById(day);

      if (!existingDay) {
        res.status(404).json({ message: "Mess menu entry not found." });
        return;
      }

      await executeQuery(
        "DELETE FROM Mess_Menu WHERE [Day] = @day",
        (request) => request.input("day", sql.NVarChar(20), day)
      );

      res.json({ message: "Mess menu entry deleted successfully." });
    })
  );
};

module.exports = registerMessRoutes;
