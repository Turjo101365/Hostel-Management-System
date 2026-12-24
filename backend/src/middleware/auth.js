const { resolveJwtSecret } = require("../utils/security");
const jwt = require("jsonwebtoken");
const { getUserName, getStudentName, getAdminRole } = require("../utils/people");
const { normalizeString } = require("../utils/values");
const { FIXED_SUPER_ADMIN_EMAIL } = require("../config/superAdmin");

const JWT_SECRET = resolveJwtSecret();

const buildAuthPayload = (user) => {
  const normalizedUser = {
    id: user.id,
    email: user.email,
    name: getUserName(user),
    phoneNumber: user.phoneNumber || null,
    role: getAdminRole(user),
  };

  const token = jwt.sign(
    { id: normalizedUser.id, email: normalizedUser.email, role: normalizedUser.role },
    JWT_SECRET,
    { expiresIn: "2h" }
  );

  return { token, user: normalizedUser };
};

const buildStudentAuthPayload = (student) => {
  const normalizedStudent = {
    id: student.Student_id ?? student.student_id ?? student.id,
    email: student.Email ?? student.email ?? null,
    name: getStudentName(student),
    phoneNumber: student.PhoneNumber ?? student.phoneNumber ?? null,
    guardianContact:
      student.Guardian_Contact ??
      student.guardian_contact ??
      student.guardianContact ??
      null,
    roomId: student.Room_id ?? student.room_id ?? null,
    role: "Student",
  };

  const token = jwt.sign(
    {
      id: normalizedStudent.id,
      email: normalizedStudent.email,
      role: normalizedStudent.role,
    },
    JWT_SECRET,
    { expiresIn: "2h" }
  );

  return { token, user: normalizedStudent };
};

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;

  if (!token) {
    res.status(401).json({ message: "Authentication token is required." });
    return;
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (error) {
    res.status(401).json({ message: "Your session has expired. Please sign in again." });
  }
};

const authorizeRoles =
  (...allowedRoles) =>
  (req, res, next) => {
    const userRole = req.user?.role;
    const userEmail = normalizeString(req.user?.email).toLowerCase();
    const hasAccess =
      allowedRoles.includes(userRole) ||
      (userRole === "SuperAdmin" && allowedRoles.includes("Admin")) ||
      (userEmail === FIXED_SUPER_ADMIN_EMAIL && allowedRoles.includes("SuperAdmin"));

    if (!hasAccess) {
      res.status(403).json({ message: "You do not have access to this resource." });
      return;
    }

    next();
  };

module.exports = {
  JWT_SECRET,
  buildAuthPayload,
  buildStudentAuthPayload,
  authenticateToken,
  authorizeRoles,
};
