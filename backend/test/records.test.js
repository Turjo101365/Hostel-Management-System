// Runs against a real SQL Server, see database.test.js.
const assert = require("node:assert/strict");
const { after, before, describe, it } = require("node:test");
const { startHostel } = require("../testing/hostel");

const options = { skip: process.env.HOSTEL_DB_TESTS === "1" ? false : "set HOSTEL_DB_TESTS=1 to run" };

describe("staff lists", options, () => {
  let hostel;
  before(async () => {
    hostel = await startHostel({ timeZone: "Asia/Dhaka" });
  });
  after(() => hostel?.stop());

  // Add, change, list and delete one record, and try wrong input on the way.
  const walkThrough = async (path, { first, second, wrong }) => {
    const admin = hostel.adminToken;
    const created = await hostel.post(path, first, admin);
    assert.equal(created.status, 201, created.body.message);
    for (const key of Object.keys(first)) assert.equal(String(created.body[key]).slice(0, 10), String(first[key]).slice(0, 10));

    const item = `${path}/${created.body.id}`;
    const changed = await hostel.put(item, second, admin);
    assert.equal(changed.status, 200, changed.body.message);
    for (const key of Object.keys(second)) assert.equal(String(changed.body[key]).slice(0, 10), String(second[key]).slice(0, 10));
    assert.deepEqual((await hostel.get(path, admin)).body, [changed.body]);

    for (const change of wrong) {
      const body = { ...first, ...change };
      assert.equal((await hostel.post(path, body, admin)).status, 400, JSON.stringify(change));
      assert.equal((await hostel.put(item, body, admin)).status, 400, JSON.stringify(change));
    }

    const student = await hostel.addStudent();
    assert.equal((await hostel.get(path, student.token)).status, 403);
    assert.equal((await hostel.put(`${path}/999999`, first, admin)).status, 404);
    assert.equal((await hostel.remove(item, admin)).status, 200);
    assert.equal((await hostel.remove(item, admin)).status, 404);
    assert.deepEqual((await hostel.get(path, admin)).body, []);
  };

  it("keeps the fee structure", () =>
    walkThrough("/api/fees", {
      first: { type: "Mess", amount: 60 },
      second: { type: "Mess and laundry", amount: 75 },
      wrong: [{ type: " " }, { type: "x".repeat(51) }, { amount: 0 }, { amount: "free" }],
    }));

  it("gives fees that arrive together their own numbers", async () => {
    const replies = await Promise.all(
      [1, 2, 3, 4, 5].map((amount) => hostel.post("/api/fees", { type: `Fee ${amount}`, amount }, hostel.adminToken))
    );
    assert.deepEqual(replies.map((reply) => reply.status), [201, 201, 201, 201, 201]);
    assert.equal(new Set(replies.map((reply) => reply.body.id)).size, 5);
  });

  it("keeps the repair requests and counts the open ones", async () => {
    const [d201, t301] = await hostel.query("SELECT Room_id AS id FROM Room WHERE Room_Number IN ('D-201', 'T-301') ORDER BY Room_Number");
    const first = { room_id: d201.id, issue_type: "Broken fan", date_reported: "2026-03-01", status: "Pending" };
    await walkThrough("/api/maintenance", {
      first,
      second: { room_id: t301.id, issue_type: "Leaking tap", date_reported: "2026-03-02", status: "In Progress" },
      wrong: [{ room_id: 99999 }, { issue_type: "" }, { date_reported: "2026-02-31" }, { status: "Lost" }],
    });

    const openRepairs = async () => (await hostel.get("/api/dashboard/summary", hostel.adminToken)).body.pendingMaintenance;
    assert.equal(await openRepairs(), 0);
    await hostel.post("/api/maintenance", first, hostel.adminToken);
    await hostel.post("/api/maintenance", { ...first, status: "Completed" }, hostel.adminToken);
    assert.equal(await openRepairs(), 1);

    const removed = await hostel.remove(`/api/rooms/${d201.id}`, hostel.adminToken);
    assert.equal(removed.status, 200, removed.body.message);
    assert.deepEqual((await hostel.get("/api/maintenance", hostel.adminToken)).body, []);
  });

  it("keeps the leave requests of students", async () => {
    const student = await hostel.addStudent();
    const other = await hostel.addStudent();
    const first = { student_id: student.id, from_date: "2026-04-10", to_date: "2026-04-12", reason: "Eid at home", status: "Pending" };
    await walkThrough("/api/leaves", {
      first,
      second: { ...first, student_id: other.id, to_date: "2026-04-10", status: "Approved" },
      wrong: [{ student_id: 99999 }, { to_date: "2026-04-09" }, { from_date: "" }, { reason: " " }, { reason: "x".repeat(256) }, { status: "Maybe" }],
    });

    await hostel.post("/api/leaves", first, hostel.adminToken);
    const removed = await hostel.remove(`/api/students/${student.id}`, hostel.adminToken);
    assert.equal(removed.status, 200, removed.body.message);
    assert.deepEqual((await hostel.get("/api/leaves", hostel.adminToken)).body, []);
  });
});
