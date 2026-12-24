const { normalizeString } = require("../utils/values");

const DAY_ORDER = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const DAY_ORDER_CASE = `
  CASE [Day]
    WHEN 'Monday' THEN 1
    WHEN 'Tuesday' THEN 2
    WHEN 'Wednesday' THEN 3
    WHEN 'Thursday' THEN 4
    WHEN 'Friday' THEN 5
    WHEN 'Saturday' THEN 6
    WHEN 'Sunday' THEN 7
    ELSE 8
  END
`;

const MESS_MEAL_TYPES = ["Breakfast", "Lunch", "Dinner"];

const APPROVAL_STATUSES = ["Pending", "Approved", "Rejected"];

const BOOKING_REQUEST_STATUSES = [...APPROVAL_STATUSES];

const PAYMENT_VERIFICATION_STATUSES = [...APPROVAL_STATUSES];

const normalizeApprovalStatus = (value) => {
  const normalized = normalizeString(value).toLowerCase();
  if (normalized === "approved" || normalized === "verified" || normalized === "accepted") {
    return "Approved";
  }
  if (normalized === "rejected") {
    return "Rejected";
  }
  return "Pending";
};

module.exports = {
  DAY_ORDER,
  DAY_ORDER_CASE,
  MESS_MEAL_TYPES,
  APPROVAL_STATUSES,
  BOOKING_REQUEST_STATUSES,
  PAYMENT_VERIFICATION_STATUSES,
  normalizeApprovalStatus,
};
