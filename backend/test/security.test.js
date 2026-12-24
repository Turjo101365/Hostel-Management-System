const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const {
  buildResetResponse,
  createAttemptLimiter,
  generateResetCode,
  hashesMatch,
  resolveJwtSecret,
} = require("../src/utils/security");

describe("resolveJwtSecret", () => {
  it("uses the configured secret", () => {
    assert.equal(resolveJwtSecret({ NODE_ENV: "production", JWT_SECRET: " a-long-secret " }), "a-long-secret");
  });

  it("refuses to start in production without a real secret", () => {
    for (const JWT_SECRET of [undefined, "", "change-this-jwt-secret"]) {
      assert.throws(() => resolveJwtSecret({ NODE_ENV: "production", JWT_SECRET }), /JWT_SECRET/);
    }
  });

  it("makes a different random secret for each development run", () => {
    const first = resolveJwtSecret({});
    assert.ok(first.length >= 64);
    assert.notEqual(first, resolveJwtSecret({}));
  });
});

describe("reset codes", () => {
  it("are always six digits", () => {
    for (let i = 0; i < 500; i += 1) assert.match(generateResetCode(), /^[1-9]\d{5}$/);
  });

  it("compare by hash, and never match an empty value", () => {
    assert.equal(hashesMatch("abcd", "abcd"), true);
    assert.equal(hashesMatch("abcd", "abce"), false);
    assert.equal(hashesMatch("abcd", "abc"), false);
    assert.equal(hashesMatch("", ""), false);
    assert.equal(hashesMatch(null, undefined), false);
  });
});

describe("createAttemptLimiter", () => {
  it("blocks one key after the limit and frees it when the window ends", () => {
    let time = 0;
    const limiter = createAttemptLimiter({ max: 3, windowMs: 1000, now: () => time });
    limiter.fail("a");
    limiter.fail("a");
    assert.equal(limiter.isBlocked("a"), false);
    limiter.fail("a");
    assert.equal(limiter.isBlocked("a"), true);
    assert.equal(limiter.isBlocked("b"), false);
    time = 1000;
    assert.equal(limiter.isBlocked("a"), false);
  });

  it("forgets failures after a success", () => {
    const limiter = createAttemptLimiter({ max: 1 });
    limiter.fail("a");
    limiter.clear("a");
    assert.equal(limiter.isBlocked("a"), false);
  });
});

describe("buildResetResponse", () => {
  const input = { email: "a@example.com", code: "123456", expiresAt: new Date(0), sentMessage: "Sent." };
  const failed = { delivered: false, previewOnly: true, failureReason: "SMTP host unreachable" };

  it("never reveals the code or the mail error in production", () => {
    const { status, body } = buildResetResponse({ ...input, emailResult: failed }, { NODE_ENV: "production" });
    assert.equal(status, 503);
    assert.doesNotMatch(JSON.stringify(body), /123456|SMTP/);
  });

  it("returns the preview code in development when no mail is sent", () => {
    assert.equal(buildResetResponse({ ...input, emailResult: failed }, {}).body.previewResetCode, "123456");
  });

  it("does not return the code when the mail was sent", () => {
    const { status, body } = buildResetResponse({ ...input, emailResult: { delivered: true, previewOnly: false } }, {});
    assert.equal(status, 200);
    assert.equal(body.previewResetCode, undefined);
    assert.equal(body.message, "Sent.");
  });
});
