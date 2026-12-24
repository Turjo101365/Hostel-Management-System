const sql = require("mssql");
const { normalizeString } = require("../utils/values");
const { shuffleItems } = require("../utils/random");
const { PUBLIC_ROOM_CATEGORIES } = require("../data/publicRooms");
const { executeQuery, queryRows } = require("../database/query");
const { ensurePublicRoomShowcaseTable } = require("../database/publicRoomsTable");
const { getAvailablePhysicalRoomCountForCategory } = require("./roomAvailability");

let publicRoomAvailabilityLastRefreshedAt = 0;

let publicRoomAvailabilityRefreshTimer = null;

const PUBLIC_ROOM_AVAILABILITY_REFRESH_MS = Math.max(
  Number(process.env.PUBLIC_ROOM_AVAILABILITY_REFRESH_MS || 180000),
  30000
);

const refreshPublicRoomAvailability = async ({ force = false } = {}) => {
  await ensurePublicRoomShowcaseTable();

  const now = Date.now();

  if (
    !force &&
    publicRoomAvailabilityLastRefreshedAt &&
    now - publicRoomAvailabilityLastRefreshedAt < PUBLIC_ROOM_AVAILABILITY_REFRESH_MS
  ) {
    return;
  }

  const showcaseRows = await queryRows(
    `
      SELECT
        Showcase_Room_id AS room_id,
        Category AS category
      FROM Public_Room_Showcase
      ORDER BY Sort_Order, Showcase_Room_id
    `
  );

  if (showcaseRows.length === 0) {
    publicRoomAvailabilityLastRefreshedAt = now;
    return;
  }

  const rowsByCategory = showcaseRows.reduce((accumulator, row) => {
    const category = normalizeString(row.category).toLowerCase();

    if (!accumulator[category]) {
      accumulator[category] = [];
    }

    accumulator[category].push(row);
    return accumulator;
  }, {});

  for (const category of PUBLIC_ROOM_CATEGORIES) {
    const categoryRows = rowsByCategory[category] || [];

    if (categoryRows.length === 0) {
      continue;
    }

    const availablePhysicalRooms = await getAvailablePhysicalRoomCountForCategory(category);
    const maxVisibleAvailableCards = Math.min(categoryRows.length, availablePhysicalRooms);
    const targetAvailableCards =
      maxVisibleAvailableCards > 0
        ? Math.floor(Math.random() * maxVisibleAvailableCards) + 1
        : 0;
    const randomizedRoomIds = shuffleItems(categoryRows.map((row) => row.room_id));
    const visibleAvailableRoomIds = new Set(randomizedRoomIds.slice(0, targetAvailableCards));

    for (const row of categoryRows) {
      const isAvailable = visibleAvailableRoomIds.has(row.room_id) ? 1 : 0;

      await executeQuery(
        `
          UPDATE Public_Room_Showcase
          SET Is_Available = @isAvailable
          WHERE Showcase_Room_id = @roomId
        `,
        (request) =>
          request
            .input("roomId", sql.Int, row.room_id)
            .input("isAvailable", sql.Bit, isAvailable)
      );
    }
  }

  publicRoomAvailabilityLastRefreshedAt = now;
};

const startPublicRoomAvailabilityRefreshLoop = () => {
  if (publicRoomAvailabilityRefreshTimer) {
    return;
  }

  publicRoomAvailabilityRefreshTimer = setInterval(() => {
    refreshPublicRoomAvailability({ force: true }).catch((error) => {
      console.error("Public room availability refresh failed:", error.message);
    });
  }, PUBLIC_ROOM_AVAILABILITY_REFRESH_MS);

  if (typeof publicRoomAvailabilityRefreshTimer.unref === "function") {
    publicRoomAvailabilityRefreshTimer.unref();
  }
};

module.exports = {
  PUBLIC_ROOM_AVAILABILITY_REFRESH_MS,
  refreshPublicRoomAvailability,
  startPublicRoomAvailabilityRefreshLoop,
};
