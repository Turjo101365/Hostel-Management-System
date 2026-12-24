const sql = require("mssql");
const { executeQuery, queryOne, getNextId } = require("../database/query");
const { STUDENT_TABLE } = require("../database/selects");
const bcrypt = require("bcrypt");
const { normalizeString, normalizeNullableString, parsePositiveInt } = require("../utils/values");
const { getPool } = require("../database/pool");
const { ensureStudentsTable } = require("../database/studentsTable");
const { reseedRoommatesForStudent } = require("../services/roommates");
const { getRoomAvailability, syncRoomOccupancy } = require("../services/roomAvailability");
const { validateEmail, validatePhoneNumber } = require("../utils/people");
const { buildStudentAuthPayload } = require("../middleware/auth");
const { buildResetResponse, generateResetCode, hashesMatch } = require("../utils/security");
const { sendResetEmail } = require("../services/mailer");
const { RESET_CODE_TTL_MINUTES, resetAttempts, hashResetCode } = require("../config/resetCodes");

const getStudentAuthProfileById = (studentId) =>
  queryOne(
    `
      SELECT
        s.Student_id AS id,
        s.Student_id AS student_id,
        s.Name AS name,
        s.Email AS email,
        s.PhoneNumber AS phone_number,
        s.Guardian_Contact AS guardian_contact,
        s.Room_id AS room_id,
        s.LastLogin AS last_login,
        r.Room_Number AS room_number,
        r.Type AS room_type,
        r.Capacity AS room_capacity,
        r.Current_Occupancy AS current_occupancy,
        hb.Block_Name AS block_name
      FROM ${STUDENT_TABLE} s
      LEFT JOIN Room r ON r.Room_id = s.Room_id
      LEFT JOIN Hostel_Block hb ON hb.Block_id = r.Hostel_Block
      WHERE s.Student_id = @studentId
    `,
    (request) => request.input("studentId", sql.Int, studentId)
  );

const registerStudent = async (req, res) => {
  const name = normalizeString(req.body.name);
  const email = String(req.body.email || "").trim().toLowerCase();
  const phoneNumber = normalizeNullableString(req.body.phoneNumber);
  const guardianContact = normalizeNullableString(
    req.body.guardianContact ?? req.body.guardian_contact
  );
  const password = String(req.body.password || "");
  const confirmPassword = String(req.body.confirmPassword || req.body.password_confirmation || "");
  const rawRoomId = req.body.room_id ?? req.body.roomId;
  const roomId =
    rawRoomId === null || rawRoomId === undefined || rawRoomId === ""
      ? null
      : parsePositiveInt(rawRoomId);

  if (!name) {
    res.status(400).json({ message: "Student name is required." });
    return;
  }

  if (!validateEmail(email)) {
    res.status(400).json({ message: "Please enter a valid email address." });
    return;
  }

  if (phoneNumber && !validatePhoneNumber(phoneNumber)) {
    res.status(400).json({ message: "Please enter a valid phone number." });
    return;
  }

  if (rawRoomId !== null && rawRoomId !== undefined && rawRoomId !== "" && !roomId) {
    res.status(400).json({ message: "Please choose a valid room." });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({ message: "Password must be at least 6 characters long." });
    return;
  }

  if (confirmPassword && password !== confirmPassword) {
    res.status(400).json({ message: "Passwords do not match." });
    return;
  }

  await ensureStudentsTable();

  const pool = await getPool();
  const existingStudent = await queryOne(
    `SELECT Student_id AS student_id FROM ${STUDENT_TABLE} WHERE Email = @email`,
    (request) => request.input("email", sql.NVarChar(100), email)
  );

  if (existingStudent) {
    res.status(409).json({ message: "An account with this email already exists." });
    return;
  }

  if (roomId) {
    const roomAvailability = await getRoomAvailability(roomId);

    if (!roomAvailability) {
      res.status(400).json({ message: "The selected room does not exist." });
      return;
    }

    if (Number(roomAvailability.current_occupancy || 0) >= Number(roomAvailability.capacity || 0)) {
      res.status(400).json({ message: "The selected room is already full." });
      return;
    }
  }

  const studentId = await getNextId(STUDENT_TABLE, "Student_id");
  const passwordHash = await bcrypt.hash(password, 10);

  const insertResult = await pool
    .request()
    .input("studentId", sql.Int, studentId)
    .input("name", sql.NVarChar(100), name)
    .input("email", sql.NVarChar(100), email)
    .input("phoneNumber", sql.NVarChar(30), phoneNumber)
    .input("roomId", sql.Int, roomId)
    .input("guardianContact", sql.NVarChar(20), guardianContact)
    .input("passwordHash", sql.NVarChar(255), passwordHash)
    .query(`
      INSERT INTO ${STUDENT_TABLE} (
        Student_id,
        Name,
        Email,
        PhoneNumber,
        Room_id,
        Guardian_Contact,
        PasswordHash
      )
      OUTPUT
        INSERTED.Student_id,
        INSERTED.Name,
        INSERTED.Email,
        INSERTED.PhoneNumber,
        INSERTED.Room_id,
        INSERTED.Guardian_Contact
      VALUES (
        @studentId,
        @name,
        @email,
        @phoneNumber,
        @roomId,
        @guardianContact,
        @passwordHash
      );
    `);

  const createdStudent = insertResult.recordset[0];
  const { token, user } = buildStudentAuthPayload(createdStudent);

  await pool
    .request()
    .input("studentId", sql.Int, studentId)
    .input("token", sql.NVarChar(500), token)
    .query(`
      UPDATE ${STUDENT_TABLE}
      SET JwtToken = @token,
          LastLogin = GETDATE()
      WHERE Student_id = @studentId;
    `);

  if (roomId) {
    await reseedRoommatesForStudent(studentId, roomId);
    await syncRoomOccupancy([roomId]);
  }

  res.status(201).json({
    message: "Student registration successful.",
    token,
    user,
  });
};

const loginStudent = async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (!validateEmail(email) || !password) {
    res.status(400).json({ message: "Email and password are required." });
    return;
  }

  await ensureStudentsTable();

  const pool = await getPool();
  const studentRecord = await queryOne(
    `SELECT * FROM ${STUDENT_TABLE} WHERE Email = @email`,
    (request) => request.input("email", sql.NVarChar(100), email)
  );

  if (!studentRecord || !studentRecord.PasswordHash) {
    res.status(404).json({ message: "Student account not found." });
    return;
  }

  const passwordMatches = await bcrypt.compare(password, studentRecord.PasswordHash);

  if (!passwordMatches) {
    res.status(401).json({ message: "Invalid password." });
    return;
  }

  const { token, user } = buildStudentAuthPayload(studentRecord);

  await pool
    .request()
    .input("studentId", sql.Int, studentRecord.Student_id)
    .input("token", sql.NVarChar(500), token)
    .query(`
      UPDATE ${STUDENT_TABLE}
      SET JwtToken = @token,
          LastLogin = GETDATE()
      WHERE Student_id = @studentId;
    `);

  res.json({
    message: "Student login successful.",
    token,
    user,
  });
};

const forgotStudentPassword = async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();

  if (!validateEmail(email)) {
    res.status(400).json({ message: "Please enter a valid email address." });
    return;
  }

  await ensureStudentsTable();

  const pool = await getPool();
  const studentRecord = await queryOne(
    `SELECT Student_id AS student_id, Email AS email FROM ${STUDENT_TABLE} WHERE Email = @email`,
    (request) => request.input("email", sql.NVarChar(100), email)
  );

  if (!studentRecord) {
    res.status(404).json({ message: "No student account was found for this email address." });
    return;
  }

  const resetCode = generateResetCode();
  const resetCodeHash = hashResetCode(resetCode);
  const expiresAt = new Date(Date.now() + RESET_CODE_TTL_MINUTES * 60 * 1000);

  await pool
    .request()
    .input("studentId", sql.Int, studentRecord.student_id)
    .input("passwordResetCodeHash", sql.NVarChar(255), resetCodeHash)
    .input("passwordResetExpiresAt", sql.DateTime, expiresAt)
    .query(`
      UPDATE ${STUDENT_TABLE}
      SET PasswordResetCodeHash = @passwordResetCodeHash,
          PasswordResetExpiresAt = @passwordResetExpiresAt
      WHERE Student_id = @studentId;
    `);

  const emailResult = await sendResetEmail({
    email,
    code: resetCode,
    expiresAt,
  });

  const { status, body } = buildResetResponse({
    email,
    code: resetCode,
    expiresAt,
    emailResult,
    sentMessage: "A reset code has been sent to the student's email.",
  });
  res.status(status).json(body);
};

const resetStudentPassword = async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const code = String(req.body.code || "").trim();
  const password = String(req.body.password || "");
  const confirmPassword = String(req.body.confirmPassword || req.body.password_confirmation || "");

  if (!validateEmail(email)) {
    res.status(400).json({ message: "Please enter a valid email address." });
    return;
  }

  if (!code) {
    res.status(400).json({ message: "Reset code is required." });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({ message: "Password must be at least 6 characters long." });
    return;
  }

  if (password !== confirmPassword) {
    res.status(400).json({ message: "Passwords do not match." });
    return;
  }

  await ensureStudentsTable();

  const pool = await getPool();
  const studentRecord = await queryOne(
    `
      SELECT Student_id AS student_id, PasswordResetCodeHash, PasswordResetExpiresAt
      FROM ${STUDENT_TABLE}
      WHERE Email = @email
    `,
    (request) => request.input("email", sql.NVarChar(100), email)
  );

  if (!studentRecord || !studentRecord.PasswordResetCodeHash) {
    res.status(400).json({ message: "No active password reset request was found for this email." });
    return;
  }

  const isExpired =
    !studentRecord.PasswordResetExpiresAt ||
    new Date(studentRecord.PasswordResetExpiresAt).getTime() < Date.now();

  if (isExpired) {
    res.status(400).json({ message: "This reset code has expired. Please request a new one." });
    return;
  }

  const attemptKey = `student:${email}`;

  if (resetAttempts.isBlocked(attemptKey)) {
    res.status(429).json({ message: "Too many wrong codes. Please wait a few minutes and request a new one." });
    return;
  }

  if (!hashesMatch(hashResetCode(code), studentRecord.PasswordResetCodeHash)) {
    resetAttempts.fail(attemptKey);
    res.status(400).json({ message: "The reset code is invalid." });
    return;
  }

  resetAttempts.clear(attemptKey);
  const passwordHash = await bcrypt.hash(password, 10);

  await pool
    .request()
    .input("studentId", sql.Int, studentRecord.student_id)
    .input("passwordHash", sql.NVarChar(255), passwordHash)
    .query(`
      UPDATE ${STUDENT_TABLE}
      SET PasswordHash = @passwordHash,
          JwtToken = NULL,
          PasswordResetCodeHash = NULL,
          PasswordResetExpiresAt = NULL
      WHERE Student_id = @studentId;
    `);

  res.json({ message: "Student password reset successful. You can sign in now." });
};

const studentAuthMe = async (req, res) => {
  await ensureStudentsTable();

  const currentStudent = await getStudentAuthProfileById(req.user.id);

  if (!currentStudent) {
    res.status(404).json({ message: "Student account not found." });
    return;
  }

  res.json({
    id: currentStudent.student_id,
    email: currentStudent.email,
    name: currentStudent.name,
    phoneNumber: currentStudent.phone_number || null,
    guardianContact: currentStudent.guardian_contact || null,
    roomId: currentStudent.room_id || null,
    role: "Student",
    lastLogin: currentStudent.last_login,
  });
};

const updateStudentProfile = async (req, res) => {
  await ensureStudentsTable();

  const name = normalizeString(req.body.name);
  const phoneNumber = normalizeNullableString(req.body.phoneNumber);
  const guardianContact = normalizeNullableString(
    req.body.guardianContact ?? req.body.guardian_contact
  );

  if (!name) {
    res.status(400).json({ message: "Name is required." });
    return;
  }

  if (phoneNumber && !validatePhoneNumber(phoneNumber)) {
    res.status(400).json({ message: "Please enter a valid phone number." });
    return;
  }

  if (guardianContact && !validatePhoneNumber(guardianContact)) {
    res.status(400).json({ message: "Please enter a valid guardian phone number." });
    return;
  }

  await executeQuery(
    `
      UPDATE ${STUDENT_TABLE}
      SET Name = @name,
          PhoneNumber = @phoneNumber,
          Guardian_Contact = @guardianContact
      WHERE Student_id = @studentId
    `,
    (request) =>
      request
        .input("studentId", sql.Int, req.user.id)
        .input("name", sql.NVarChar(100), name)
        .input("phoneNumber", sql.NVarChar(30), phoneNumber)
        .input("guardianContact", sql.NVarChar(20), guardianContact)
  );

  const updatedStudent = await getStudentAuthProfileById(req.user.id);

  if (!updatedStudent) {
    res.status(404).json({ message: "Student account not found." });
    return;
  }

  res.json({
    id: updatedStudent.student_id,
    email: updatedStudent.email,
    name: updatedStudent.name,
    phoneNumber: updatedStudent.phone_number || null,
    guardianContact: updatedStudent.guardian_contact || null,
    roomId: updatedStudent.room_id || null,
    role: "Student",
    lastLogin: updatedStudent.last_login,
    message: "Profile updated successfully.",
  });
};

module.exports = {
  getStudentAuthProfileById,
  registerStudent,
  loginStudent,
  forgotStudentPassword,
  resetStudentPassword,
  studentAuthMe,
  updateStudentProfile,
};
