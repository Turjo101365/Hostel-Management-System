const crypto = require("crypto");

const PLACEHOLDER_SECRETS = new Set(["change-this-jwt-secret", "secret", "changeme"]);

const isProduction = (env = process.env) => env.NODE_ENV === "production";

/**
 * The key that signs session tokens. In production it must be configured: a built-in default is
 * public, so anyone could sign an admin token with it. Elsewhere a missing key is replaced by a
 * random one that lasts until the server restarts.
 */
const resolveJwtSecret = (env = process.env) => {
  const configured = String(env.JWT_SECRET || "").trim();

  if (configured && !(isProduction(env) && PLACEHOLDER_SECRETS.has(configured))) {
    return configured;
  }

  if (isProduction(env)) {
    throw new Error("JWT_SECRET is missing or a placeholder. Set it to a long random value before starting in production.");
  }

  console.warn("JWT_SECRET is not set: using a random one, so sessions end when the server restarts.");
  return crypto.randomBytes(48).toString("hex");
};

/** Six digits from the system's secure random source. */
const generateResetCode = () => String(crypto.randomInt(100000, 1000000));

/** Compares two hex digests without leaking, through timing, how much of them matches. */
const hashesMatch = (a, b) => {
  const left = Buffer.from(String(a || ""), "utf8");
  const right = Buffer.from(String(b || ""), "utf8");
  return left.length > 0 && left.length === right.length && crypto.timingSafeEqual(left, right);
};

/**
 * Counts wrong guesses per key. After `max` failures inside `windowMs` the key is blocked until the
 * window ends. Kept in memory, so it covers one server process and resets on restart.
 */
const createAttemptLimiter = ({ max = 5, windowMs = 15 * 60 * 1000, now = Date.now } = {}) => {
  const entries = new Map();

  const current = (key) => {
    const entry = entries.get(key);
    if (entry && entry.endsAt <= now()) {
      entries.delete(key);
      return undefined;
    }
    return entry;
  };

  return {
    isBlocked: (key) => (current(key)?.failures || 0) >= max,
    fail: (key) => {
      if (entries.size > 10000) {
        for (const known of [...entries.keys()]) current(known);
      }
      const entry = current(key) || { failures: 0, endsAt: now() + windowMs };
      entry.failures += 1;
      entries.set(key, entry);
    },
    clear: (key) => entries.delete(key),
  };
};

/**
 * What the forgot-password endpoints answer. The code itself is only returned outside production,
 * where the reset page shows it as a development preview when no mail server is set up.
 */
const buildResetResponse = ({ email, code, expiresAt, emailResult, sentMessage }, env = process.env) => {
  if (!emailResult.delivered && isProduction(env)) {
    return { status: 503, body: { message: "The reset email could not be sent. Please try again later or contact the hostel office." } };
  }

  return {
    status: 200,
    body: {
      message: emailResult.delivered
        ? sentMessage
        : "Reset code generated. Configure SMTP to deliver emails automatically.",
      email,
      emailSent: emailResult.delivered,
      previewResetCode: emailResult.previewOnly ? code : undefined,
      deliveryError: emailResult.delivered ? undefined : emailResult.failureReason,
      expiresAt: expiresAt.toISOString(),
    },
  };
};

module.exports = { resolveJwtSecret, generateResetCode, hashesMatch, createAttemptLimiter, buildResetResponse };
