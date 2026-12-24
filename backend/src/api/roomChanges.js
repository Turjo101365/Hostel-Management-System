const { PUBLIC_ROOM_CATEGORIES } = require("../data/publicRooms");
const { ensureRoomChangeTable } = require("../database/roomChangeTable");
const { getStudentAuthProfileById } = require("../handlers/studentAuth");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");
const {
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
} = require("../services/roomChanges");
const { asyncHandler } = require("../utils/asyncHandler");
const { normalizeString, normalizeNullableString, parsePositiveInt } = require("../utils/values");

const withTable = asyncHandler(async (req, res, next) => {
  await ensureRoomChangeTable();
  next();
});

const sendResult = (res, result, status = 200) => {
  if (result.error) {
    res.status(result.error.status).json({ message: result.error.message });
    return;
  }
  res.status(status).json(result.request);
};

const registerStudentRoomChangeRoutes = (router) => {
  const student = [authenticateToken, authorizeRoles("Student"), withTable];

  router.get(
    "/api/student/room-changes",
    student,
    asyncHandler(async (req, res) => {
      const studentId = parsePositiveInt(req.user?.id);
      const [profile, rooms, requests] = await Promise.all([
        getStudentAuthProfileById(studentId),
        getRoomsWithFreeBeds(),
        getRoomChanges({ studentId }),
      ]);

      if (!profile) {
        res.status(404).json({ message: "Student account not found." });
        return;
      }

      res.json({
        room: profile.room_id
          ? {
              room_id: profile.room_id,
              room_number: profile.room_number,
              block_name: profile.block_name,
              category: getCategoryForCapacity(profile.room_capacity),
            }
          : null,
        categories: countFreeBedsByCategory(rooms, profile.room_id),
        requests,
      });
    })
  );

  router.post(
    "/api/student/room-changes",
    student,
    asyncHandler(async (req, res) => {
      const category = normalizeString(req.body?.category).toLowerCase();
      const reason = normalizeString(req.body?.reason);

      if (!PUBLIC_ROOM_CATEGORIES.includes(category)) {
        res.status(400).json({ message: "Please choose the kind of room you want." });
        return;
      }

      if (reason.length < 5 || reason.length > MAX_REASON_LENGTH) {
        res.status(400).json({ message: `Please give a reason of 5 to ${MAX_REASON_LENGTH} characters.` });
        return;
      }

      const studentId = parsePositiveInt(req.user?.id);
      sendResult(res, await createRoomChange({ studentId, category, reason }), 201);
    })
  );

  router.delete(
    "/api/student/room-changes/:id",
    student,
    asyncHandler(async (req, res) => {
      const requestId = parsePositiveInt(req.params.id);

      if (!requestId) {
        res.status(400).json({ message: "A valid request ID is required." });
        return;
      }

      sendResult(res, await cancelRoomChange({ requestId, studentId: parsePositiveInt(req.user?.id) }));
    })
  );
};

const registerRoomChangeRoutes = (router) => {
  router.get(
    "/room-changes",
    withTable,
    asyncHandler(async (req, res) => {
      const requestedStatus = normalizeString(req.query.status);
      const status = ROOM_CHANGE_STATUSES.find(
        (known) => known.toLowerCase() === requestedStatus.toLowerCase()
      );

      if (requestedStatus && !status) {
        res.status(400).json({
          message: `Invalid status. Allowed values: ${ROOM_CHANGE_STATUSES.join(", ")}.`,
        });
        return;
      }

      const [requests, rooms] = await Promise.all([getRoomChanges({ status }), getRoomsWithFreeBeds()]);
      res.json({ requests, rooms });
    })
  );

  router.put(
    "/room-changes/:id",
    withTable,
    asyncHandler(async (req, res) => {
      const requestId = parsePositiveInt(req.params.id);
      const status = normalizeString(req.body?.status);
      const note = normalizeNullableString(req.body?.note);
      const hasRoom = Boolean(req.body?.room_id);
      const roomId = hasRoom ? parsePositiveInt(req.body.room_id) : null;
      const adminId = parsePositiveInt(req.user?.id);

      if (!requestId) {
        res.status(400).json({ message: "A valid request ID is required." });
        return;
      }

      if (note && note.length > MAX_NOTE_LENGTH) {
        res.status(400).json({ message: `The note can have ${MAX_NOTE_LENGTH} characters at most.` });
        return;
      }

      if (hasRoom && !roomId) {
        res.status(400).json({ message: "Please choose a valid room." });
        return;
      }

      if (status === "Approved") {
        sendResult(res, await approveRoomChange({ requestId, roomId, note, adminId }));
      } else if (status === "Rejected") {
        sendResult(res, await rejectRoomChange({ requestId, note, adminId }));
      } else {
        res.status(400).json({ message: "The status must be Approved or Rejected." });
      }
    })
  );
};

module.exports = {
  registerStudentRoomChangeRoutes,
  registerRoomChangeRoutes,
};
