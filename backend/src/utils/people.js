const { normalizeString } = require("./values");
const { FIXED_SUPER_ADMIN_EMAIL } = require("../config/superAdmin");

const getDisplayName = (email) =>
  email
    .split("@")[0]
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const getUserName = (user) => normalizeString(user.fullName) || getDisplayName(user.email);

const getStudentName = (student) => normalizeString(student.Name || student.name);

const getAdminRole = (user) => {
  const normalizedEmail = normalizeString(user.email).toLowerCase();
  if (normalizedEmail === FIXED_SUPER_ADMIN_EMAIL) {
    return "SuperAdmin";
  }

  const role = normalizeString(user.Role ?? user.role);
  return role === "SuperAdmin" ? "SuperAdmin" : "Admin";
};

const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const validatePhoneNumber = (phoneNumber) => /^\+?[\d\s()-]{7,20}$/.test(phoneNumber);

module.exports = {
  getDisplayName,
  getUserName,
  getStudentName,
  getAdminRole,
  validateEmail,
  validatePhoneNumber,
};
