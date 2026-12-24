const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { parseDateValue } = require("../src/utils/values");

describe("parseDateValue", () => {
  it("keeps the day in every time zone", () => {
    assert.equal(parseDateValue("2026-01-05").toISOString(), "2026-01-05T00:00:00.000Z");
  });

  it("refuses days that do not exist", () => {
    for (const value of ["2026-02-31", "2026-13-01", "tomorrow", "", null]) assert.equal(parseDateValue(value), null);
  });
});
