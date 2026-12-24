const sql = require("mssql");
const { normalizeNullableString } = require("../utils/values");
const { MESS_MEAL_TYPES } = require("../data/statuses");
const { executeQuery, getNextId } = require("../database/query");

const replaceMessMealsForDay = async (day, meals) => {
  await executeQuery(
    "DELETE FROM Mess_Menu WHERE [Day] = @day",
    (request) => request.input("day", sql.NVarChar(20), day)
  );

  let nextMenuId = await getNextId("Mess_Menu", "Menu_Id");

  for (const mealType of MESS_MEAL_TYPES) {
    const items = normalizeNullableString(meals[mealType.toLowerCase()]);

    if (!items) {
      continue;
    }

    await executeQuery(
      `
        INSERT INTO Mess_Menu (Menu_Id, [Day], Meal_type, Items)
        VALUES (@menuId, @day, @mealType, @items)
      `,
      (request) =>
        request
          .input("menuId", sql.Int, nextMenuId)
          .input("day", sql.NVarChar(20), day)
          .input("mealType", sql.NVarChar(20), mealType)
          .input("items", sql.NVarChar(255), items)
    );

    nextMenuId += 1;
  }
};

module.exports = {
  replaceMessMealsForDay,
};
