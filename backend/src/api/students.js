const { asyncHandler } = require("../utils/asyncHandler");
const { queryRows, queryOne, getNextId, executeQuery } = require("../database/query");
const { studentSelectQuery, STUDENT_TABLE } = require("../database/selects");
const { normalizeString, normalizeNullableString, parsePositiveInt } = require("../utils/values");
const { validateEmail, validatePhoneNumber } = require("../utils/people");
const { getRoomAvailability, syncRoomOccupancy } = require("../services/roomAvailability");
const sql = require("mssql");
const { reseedRoommatesForStudent } = require("../services/roommates");
const { ensureLeavesTable } = require("../database/leavesTable");
const { getStudentById } = require("../database/lookups");

const registerStudentRoutes = (router) => {
  router.get(
    "/students",
    asyncHandler(async (req, res) => {
      const rows = await queryRows(`${studentSelectQuery} ORDER BY s.Student_id`);

      res.json(rows);
    })
  );

  router.post(
    "/students",
    asyncHandler(async (req, res) => {
      const name = normalizeString(req.body.name);
      const email = normalizeNullableString(req.body.email)?.toLowerCase() || null;
      const phoneNumber = normalizeNullableString(req.body.phone_number ?? req.body.phoneNumber);
      const roomId = parsePositiveInt(req.body.room_id);
      const guardianContact = normalizeNullableString(req.body.guardian_contact);

      if (!name) {
        res.status(400).json({ message: "Student name is required." });
        return;
      }

      if (!roomId) {
        res.status(400).json({ message: "Please choose a valid room." });
        return;
      }

      if (email && !validateEmail(email)) {
        res.status(400).json({ message: "Please enter a valid email address." });
        return;
      }

      if (phoneNumber && !validatePhoneNumber(phoneNumber)) {
        res.status(400).json({ message: "Please enter a valid phone number." });
        return;
      }

      const roomAvailability = await getRoomAvailability(roomId);

      if (!roomAvailability) {
        res.status(400).json({ message: "The selected room does not exist." });
        return;
      }

      if (Number(roomAvailability.current_occupancy || 0) >= Number(roomAvailability.capacity || 0)) {
        res.status(400).json({ message: "The selected room is already full." });
        return;
      }

      if (email) {
        const existingEmail = await queryOne(
          `SELECT Student_id AS student_id FROM ${STUDENT_TABLE} WHERE LOWER(Email) = @email`,
          (request) => request.input("email", sql.NVarChar(100), email)
        );

        if (existingEmail) {
          res.status(409).json({ message: "Another student already uses this email address." });
          return;
        }
      }

      const studentId = await getNextId(STUDENT_TABLE, "Student_id");

      await executeQuery(
        `
          INSERT INTO ${STUDENT_TABLE} (Student_id, Name, Email, PhoneNumber, Room_id, Guardian_Contact)
          VALUES (@studentId, @name, @email, @phoneNumber, @roomId, @guardianContact)
        `,
        (request) =>
          request
            .input("studentId", sql.Int, studentId)
            .input("name", sql.NVarChar(100), name)
            .input("email", sql.NVarChar(100), email)
            .input("phoneNumber", sql.NVarChar(30), phoneNumber)
            .input("roomId", sql.Int, roomId)
            .input("guardianContact", sql.NVarChar(20), guardianContact)
      );

      await reseedRoommatesForStudent(studentId, roomId);
      await syncRoomOccupancy([roomId]);

      const student = await getStudentById(studentId);
      res.status(201).json(student);
    })
  );

  router.put(
    "/students/:id",
    asyncHandler(async (req, res) => {
      const studentId = parsePositiveInt(req.params.id);
      const name = normalizeString(req.body.name);
      const email = normalizeNullableString(req.body.email)?.toLowerCase() || null;
      const phoneNumber = normalizeNullableString(req.body.phone_number ?? req.body.phoneNumber);
      const roomId = parsePositiveInt(req.body.room_id);
      const guardianContact = normalizeNullableString(req.body.guardian_contact);

      if (!studentId) {
        res.status(400).json({ message: "A valid student ID is required." });
        return;
      }

      if (!name) {
        res.status(400).json({ message: "Student name is required." });
        return;
      }

      if (!roomId) {
        res.status(400).json({ message: "Please choose a valid room." });
        return;
      }

      if (email && !validateEmail(email)) {
        res.status(400).json({ message: "Please enter a valid email address." });
        return;
      }

      if (phoneNumber && !validatePhoneNumber(phoneNumber)) {
        res.status(400).json({ message: "Please enter a valid phone number." });
        return;
      }

      const existingStudent = await queryOne(
        `SELECT Student_id AS student_id, Room_id AS room_id FROM ${STUDENT_TABLE} WHERE Student_id = @studentId`,
        (request) => request.input("studentId", sql.Int, studentId)
      );

      if (!existingStudent) {
        res.status(404).json({ message: "Student not found." });
        return;
      }

      const roomAvailability = await getRoomAvailability(roomId, studentId);

      if (!roomAvailability) {
        res.status(400).json({ message: "The selected room does not exist." });
        return;
      }

      if (Number(roomAvailability.current_occupancy || 0) >= Number(roomAvailability.capacity || 0)) {
        res.status(400).json({ message: "The selected room is already full." });
        return;
      }

      if (email) {
        const emailOwner = await queryOne(
          `
            SELECT Student_id AS student_id
            FROM ${STUDENT_TABLE}
            WHERE LOWER(Email) = @email
              AND Student_id <> @studentId
          `,
          (request) =>
            request
              .input("email", sql.NVarChar(100), email)
              .input("studentId", sql.Int, studentId)
        );

        if (emailOwner) {
          res.status(409).json({ message: "Another student already uses this email address." });
          return;
        }
      }

      await executeQuery(
        `
          UPDATE ${STUDENT_TABLE}
          SET Name = @name,
              Email = @email,
              PhoneNumber = @phoneNumber,
              Room_id = @roomId,
              Guardian_Contact = @guardianContact
          WHERE Student_id = @studentId
        `,
        (request) =>
          request
            .input("studentId", sql.Int, studentId)
            .input("name", sql.NVarChar(100), name)
            .input("email", sql.NVarChar(100), email)
            .input("phoneNumber", sql.NVarChar(30), phoneNumber)
            .input("roomId", sql.Int, roomId)
            .input("guardianContact", sql.NVarChar(20), guardianContact)
      );

      await reseedRoommatesForStudent(studentId, roomId);
      await syncRoomOccupancy([existingStudent.room_id, roomId]);

      const student = await getStudentById(studentId);
      res.json(student);
    })
  );

  router.delete(
    "/students/:id",
    asyncHandler(async (req, res) => {
      const studentId = parsePositiveInt(req.params.id);

      if (!studentId) {
        res.status(400).json({ message: "A valid student ID is required." });
        return;
      }

      const existingStudent = await queryOne(
        `SELECT Student_id AS student_id, Room_id AS room_id FROM ${STUDENT_TABLE} WHERE Student_id = @studentId`,
        (request) => request.input("studentId", sql.Int, studentId)
      );

      if (!existingStudent) {
        res.status(404).json({ message: "Student not found." });
        return;
      }

      await ensureLeavesTable();
      await executeQuery(
        `
          DELETE FROM Leave_Request WHERE student_id = @studentId;
          DELETE FROM Student_Roommate_Profile WHERE Student_id = @studentId;
          DELETE FROM Student_Room_Booking WHERE Student_id = @studentId;
          DELETE FROM Payment WHERE Student_id = @studentId;
          DELETE FROM ${STUDENT_TABLE} WHERE Student_id = @studentId;
        `,
        (request) => request.input("studentId", sql.Int, studentId)
      );

      await syncRoomOccupancy([existingStudent.room_id]);

      res.json({ message: "Student deleted successfully." });
    })
  );
};

module.exports = registerStudentRoutes;
