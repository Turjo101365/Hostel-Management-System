const sql = require("mssql");
const bcrypt = require("bcrypt");
const { getPool } = require("../database/pool");
const { executeQuery, queryOne } = require("../database/query");
const { ensureUserColumns, ensureAdminInvitationsTable, ensureFixedSuperAdminAccount } = require("../database/usersTable");
const { getDisplayName, getUserName, getAdminRole, validateEmail, validatePhoneNumber } = require("../utils/people");
const { JWT_SECRET, buildAuthPayload } = require("../middleware/auth");
const jwt = require("jsonwebtoken");
const { buildResetResponse, generateResetCode, hashesMatch } = require("../utils/security");
const { sendResetEmail, sendAdminInviteEmail } = require("../services/mailer");
const { RESET_CODE_TTL_MINUTES, resetAttempts, hashResetCode } = require("../config/resetCodes");
const { normalizeString, normalizeNullableString } = require("../utils/values");
const crypto = require("crypto");

const registerUser = async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const inviteToken = String(req.body.token || "").trim();

  if (!validateEmail(email)) {
    res.status(400).json({ message: "Please enter a valid email address." });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({ message: "Password must be at least 6 characters long." });
    return;
  }

  await ensureUserColumns();
  await ensureAdminInvitationsTable();

  const pool = await getPool();
  const existingUser = await queryOne(
    "SELECT id FROM Users WHERE email = @email",
    (request) => request.input("email", sql.NVarChar, email)
  );

  if (existingUser) {
    res.status(409).json({ message: "An account with this email already exists." });
    return;
  }

  if (!inviteToken) {
    res.status(400).json({ message: "A valid admin invitation token is required." });
    return;
  }

  const invitation = await queryOne(
    `
      SELECT TOP 1 Id, Email, Token, IsUsed
      FROM AdminInvitations
      WHERE Token = @token
        AND Email = @email
    `,
    (request) =>
      request
        .input("token", sql.NVarChar(128), inviteToken)
        .input("email", sql.NVarChar(100), email)
  );

  if (!invitation || invitation.IsUsed) {
    res.status(400).json({ message: "This admin invitation is invalid or has already been used." });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const fullName = getDisplayName(email); 
  const insertResult = await pool
    .request()
    .input("email", sql.NVarChar, email)
    .input("passwordHash", sql.NVarChar, passwordHash)
    .input("fullName", sql.NVarChar(120), fullName)
    .input("role", sql.NVarChar(20), "Admin")
    .query(`
      INSERT INTO Users (email, passwordHash, fullName, Role)
      OUTPUT INSERTED.id, INSERTED.email, INSERTED.fullName, INSERTED.phoneNumber, INSERTED.Role AS role
      VALUES (@email, @passwordHash, @fullName, @role);
    `);

  const createdUser = insertResult.recordset[0];
  const { token: authToken, user } = buildAuthPayload(createdUser);

  await pool
    .request()
    .input("id", sql.Int, createdUser.id)
    .input("token", sql.NVarChar(500), authToken)
    .query(`
      UPDATE Users
      SET jwtToken = @token, lastLogin = GETDATE()
      WHERE id = @id;
    `);

  await pool
    .request()
    .input("id", sql.Int, invitation.Id)
    .query(`
      UPDATE AdminInvitations
      SET IsUsed = 1
      WHERE Id = @id;
    `);

  res.status(201).json({
    message: "Registration successful.",
    token: authToken,
    user,
  });
};

const loginUser = async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (!validateEmail(email) || !password) {
    res.status(400).json({ message: "Email and password are required." });
    return;
  }

  await ensureUserColumns();
  await ensureFixedSuperAdminAccount();

  const pool = await getPool();
  const userRecord = await queryOne(
    `
      SELECT
        id,
        email,
        fullName,
        phoneNumber,
        Role AS role,
        passwordHash
      FROM Users
      WHERE email = @email
    `,
    (request) => request.input("email", sql.NVarChar, email)
  );

  if (!userRecord) {
    res.status(404).json({ message: "User not found." });
    return;
  }

  const passwordMatches = await bcrypt.compare(password, userRecord.passwordHash);

  if (!passwordMatches) {
    res.status(401).json({ message: "Invalid password." });
    return;
  }

  const resolvedRole = getAdminRole(userRecord);
  const user = {
    id: userRecord.id,
    email: userRecord.email,
    name: getUserName(userRecord),
    phoneNumber: userRecord.phoneNumber || null,
    role: resolvedRole,
  };
  const token = jwt.sign(
    { id: user.id, email: user.email, role: resolvedRole },
    JWT_SECRET,
    { expiresIn: "2h" }
  );

  await pool
    .request()
    .input("id", sql.Int, userRecord.id)
    .input("token", sql.NVarChar(500), token)
    .query(`
      UPDATE Users
      SET jwtToken = @token, lastLogin = GETDATE()
      WHERE id = @id;
    `);

  res.json({
    message: "Login successful.",
    token,
    user,
  });
};

const forgotPassword = async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();

  if (!validateEmail(email)) {
    res.status(400).json({ message: "Please enter a valid email address." });
    return;
  }

  await ensureUserColumns();

  const pool = await getPool();
  const userRecord = await queryOne(
    "SELECT id, email FROM Users WHERE email = @email",
    (request) => request.input("email", sql.NVarChar, email)
  );

  if (!userRecord) {
    res.status(404).json({ message: "No account was found for this email address." });
    return;
  }

  const resetCode = generateResetCode();
  const resetCodeHash = hashResetCode(resetCode);
  const expiresAt = new Date(Date.now() + RESET_CODE_TTL_MINUTES * 60 * 1000);

  await pool
    .request()
    .input("id", sql.Int, userRecord.id)
    .input("passwordResetCodeHash", sql.NVarChar(255), resetCodeHash)
    .input("passwordResetExpiresAt", sql.DateTime, expiresAt)
    .query(`
      UPDATE Users
      SET passwordResetCodeHash = @passwordResetCodeHash,
          passwordResetExpiresAt = @passwordResetExpiresAt
      WHERE id = @id;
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
    sentMessage: "A reset code has been sent to your email.",
  });
  res.status(status).json(body);
};

const resetPassword = async (req, res) => {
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

  await ensureUserColumns();

  const pool = await getPool();
  const userRecord = await queryOne(
    `
      SELECT id, passwordResetCodeHash, passwordResetExpiresAt
      FROM Users
      WHERE email = @email
    `,
    (request) => request.input("email", sql.NVarChar, email)
  );

  if (!userRecord || !userRecord.passwordResetCodeHash) {
    res.status(400).json({ message: "No active password reset request was found for this email." });
    return;
  }

  const isExpired =
    !userRecord.passwordResetExpiresAt ||
    new Date(userRecord.passwordResetExpiresAt).getTime() < Date.now();

  if (isExpired) {
    res.status(400).json({ message: "This reset code has expired. Please request a new one." });
    return;
  }

  const attemptKey = `user:${email}`;

  if (resetAttempts.isBlocked(attemptKey)) {
    res.status(429).json({ message: "Too many wrong codes. Please wait a few minutes and request a new one." });
    return;
  }

  if (!hashesMatch(hashResetCode(code), userRecord.passwordResetCodeHash)) {
    resetAttempts.fail(attemptKey);
    res.status(400).json({ message: "The reset code is invalid." });
    return;
  }

  resetAttempts.clear(attemptKey);
  const passwordHash = await bcrypt.hash(password, 10);

  await pool
    .request()
    .input("id", sql.Int, userRecord.id)
    .input("passwordHash", sql.NVarChar, passwordHash)
    .query(`
      UPDATE Users
      SET passwordHash = @passwordHash,
          jwtToken = NULL,
          passwordResetCodeHash = NULL,
          passwordResetExpiresAt = NULL
      WHERE id = @id;
    `);

  res.json({ message: "Password reset successful. You can sign in with your new password now." });
};

const authMe = async (req, res) => {
  await ensureUserColumns();

  const currentUser = await queryOne(
    `
      SELECT id, email, fullName, phoneNumber, lastLogin, Role AS role
      FROM Users
      WHERE id = @id
    `,
    (request) => request.input("id", sql.Int, req.user.id)
  );

  if (!currentUser) {
    res.status(404).json({ message: "User not found." });
    return;
  }

  res.json({
    id: currentUser.id,
    email: currentUser.email,
    name: getUserName(currentUser),
    phoneNumber: currentUser.phoneNumber || null,
    role: getAdminRole(currentUser),
    lastLogin: currentUser.lastLogin,
  });
};

const updateProfile = async (req, res) => {
  await ensureUserColumns();

  const fullName = normalizeString(req.body.name);
  const phoneNumber = normalizeNullableString(req.body.phoneNumber);

  if (!fullName) {
    res.status(400).json({ message: "Name is required." });
    return;
  }

  if (phoneNumber && !validatePhoneNumber(phoneNumber)) {
    res.status(400).json({ message: "Please enter a valid phone number." });
    return;
  }

  await executeQuery(
    `
      UPDATE Users
      SET fullName = @fullName,
          phoneNumber = @phoneNumber
      WHERE id = @id
    `,
    (request) =>
      request
        .input("id", sql.Int, req.user.id)
        .input("fullName", sql.NVarChar(120), fullName)
        .input("phoneNumber", sql.NVarChar(30), phoneNumber)
  );

  const updatedUser = await queryOne(
    `
      SELECT id, email, fullName, phoneNumber, lastLogin, Role AS role
      FROM Users
      WHERE id = @id
    `,
    (request) => request.input("id", sql.Int, req.user.id)
  );

  res.json({
    id: updatedUser.id,
    email: updatedUser.email,
    name: getUserName(updatedUser),
    phoneNumber: updatedUser.phoneNumber || null,
    role: getAdminRole(updatedUser),
    lastLogin: updatedUser.lastLogin,
    message: "Profile updated successfully.",
  });
};

const inviteAdmin = async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();

  if (!validateEmail(email)) {
    res.status(400).json({ message: "Please enter a valid email address." });
    return;
  }

  await ensureUserColumns();
  await ensureAdminInvitationsTable();

  const existingUser = await queryOne(
    "SELECT id FROM Users WHERE email = @email",
    (request) => request.input("email", sql.NVarChar(100), email)
  );

  if (existingUser) {
    res.status(409).json({ message: "An admin account with this email already exists." });
    return;
  }

  const token = crypto.randomBytes(32).toString("hex");
  const pool = await getPool();

  await pool
    .request()
    .input("email", sql.NVarChar(100), email)
    .input("token", sql.NVarChar(128), token)
    .query(`
      INSERT INTO AdminInvitations (Email, Token)
      VALUES (@email, @token);
    `);

  const emailResult = await sendAdminInviteEmail({ email, token });

  res.status(201).json({
    message: emailResult.delivered
      ? "Admin invitation sent successfully."
      : "Invitation created, but email delivery failed. Use the registration link below.",
    email,
    invitationSent: emailResult.delivered,
    registrationUrl: emailResult.previewOnly ? emailResult.registrationUrl : undefined,
    deliveryError: emailResult.delivered ? undefined : emailResult.failureReason,
  });
};

module.exports = {
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword,
  authMe,
  updateProfile,
  inviteAdmin,
};
