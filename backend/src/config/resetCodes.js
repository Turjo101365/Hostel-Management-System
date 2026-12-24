const { createAttemptLimiter } = require("../utils/security");
const crypto = require("crypto");

const RESET_CODE_TTL_MINUTES = Number(process.env.RESET_CODE_TTL_MINUTES || 15);

const resetAttempts = createAttemptLimiter({ max: 5, windowMs: RESET_CODE_TTL_MINUTES * 60 * 1000 });

const hashResetCode = (code) =>
  crypto.createHash("sha256").update(code).digest("hex");

module.exports = {
  RESET_CODE_TTL_MINUTES,
  resetAttempts,
  hashResetCode,
};
