// Runs against a real SQL Server, see database.test.js.
const assert = require("node:assert/strict");
const { after, before, describe, it } = require("node:test");
const { startHostel } = require("../testing/hostel");

const options = { skip: process.env.HOSTEL_DB_TESTS === "1" ? false : "set HOSTEL_DB_TESTS=1 to run" };

const day = (offset) => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset)).toISOString().slice(0, 10);
};

describe("requests of students", options, () => {
  let hostel;
  before(async () => {
    hostel = await startHostel();
  });
  after(() => hostel?.stop());

  const living = async (number) => {
    const student = await hostel.addStudent();
    await hostel.query(`
      UPDATE Students SET Room_id = (SELECT Room_id FROM Room WHERE Room_Number = '${number}')
      WHERE Student_id = ${student.id}
    `);
    return student;
  };

  it("lets a student report a repair that roommates and staff can follow", async () => {
    const url = "/api/student/repairs";
    const [student, roommate, neighbour] = [await living("D-201"), await living("D-201"), await living("D-202")];

    const created = await hostel.post(url, { issue_type: "  Broken fan " }, student.token);
    assert.equal(created.status, 201, created.body.message);
    assert.equal(created.body.issue_type, "Broken fan");
    assert.equal(created.body.status, "Pending");
    assert.equal(created.body.date_reported.slice(0, 10), day(0));

    const seen = (await hostel.get(url, roommate.token)).body;
    assert.equal(seen.room.room_number, "D-201");
    assert.deepEqual(seen.repairs, [created.body]);
    assert.deepEqual((await hostel.get(url, neighbour.token)).body.repairs, []);

    assert.equal((await hostel.post(url, { issue_type: "broken FAN" }, roommate.token)).status, 409);

    const [repair] = (await hostel.get("/api/maintenance", hostel.adminToken)).body;
    assert.equal(repair.room_number, "D-201");
    const done = { room_id: repair.room_id, issue_type: repair.issue_type, date_reported: day(0), status: "Completed" };
    assert.equal((await hostel.put(`/api/maintenance/${repair.id}`, done, hostel.adminToken)).status, 200);
    assert.equal((await hostel.get(url, student.token)).body.repairs[0].status, "Completed");
    assert.equal((await hostel.post(url, { issue_type: "Broken fan" }, student.token)).status, 201);
  });

  it("refuses a repair without a room, a text or a student account", async () => {
    const url = "/api/student/repairs";
    const homeless = await hostel.addStudent();
    assert.deepEqual((await hostel.get(url, homeless.token)).body, { room: null, repairs: [] });
    assert.equal((await hostel.post(url, { issue_type: "Broken fan" }, homeless.token)).status, 409);

    const student = await living("T-301");
    for (const issue_type of ["", "ab", "x".repeat(101)]) {
      assert.equal((await hostel.post(url, { issue_type }, student.token)).status, 400);
    }
    assert.equal((await hostel.get(url)).status, 401);
    assert.equal((await hostel.get(url, hostel.adminToken)).status, 403);
  });

  it("lets a student ask for leave and withdraw it until it is answered", async () => {
    const url = "/api/student/leaves";
    const [student, other] = [await hostel.addStudent(), await hostel.addStudent()];
    const leave = { from_date: day(3), to_date: day(5), reason: "Eid at home" };

    const created = await hostel.post(url, leave, student.token);
    assert.equal(created.status, 201, created.body.message);
    assert.equal(created.body.from_date.slice(0, 10), leave.from_date);
    assert.equal(created.body.to_date.slice(0, 10), leave.to_date);
    assert.equal(created.body.status, "Pending");
    assert.deepEqual((await hostel.get(url, student.token)).body.leaves, [created.body]);
    assert.deepEqual((await hostel.get(url, other.token)).body.leaves, []);

    const item = `${url}/${created.body.id}`;
    assert.equal((await hostel.remove(item, other.token)).status, 404);
    assert.equal((await hostel.remove(item, student.token)).status, 200);
    assert.deepEqual((await hostel.get(url, student.token)).body.leaves, []);

    const again = (await hostel.post(url, leave, student.token)).body;
    const answer = { ...leave, student_id: student.id, status: "Approved" };
    assert.equal((await hostel.put(`/api/leaves/${again.id}`, answer, hostel.adminToken)).status, 200);
    assert.equal((await hostel.remove(`${url}/${again.id}`, student.token)).status, 404);
    assert.equal((await hostel.get(url, student.token)).body.leaves[0].status, "Approved");
  });

  it("refuses wrong days and days that were asked for before", async () => {
    const url = "/api/student/leaves";
    const student = await hostel.addStudent();
    const leave = { from_date: day(10), to_date: day(12), reason: "Family visit" };
    const send = (change) => hostel.post(url, { ...leave, ...change }, student.token);

    for (const change of [{ from_date: "" }, { to_date: day(9) }, { from_date: day(-2) }, { reason: " " }, { reason: "x".repeat(256) }]) {
      assert.equal((await send(change)).status, 400, JSON.stringify(change));
    }

    const first = await send({});
    assert.equal(first.status, 201);
    assert.equal((await send({ from_date: day(12), to_date: day(14) })).status, 409);
    assert.equal((await send({ from_date: day(13), to_date: day(14) })).status, 201);

    const rejected = { ...leave, student_id: student.id, status: "Rejected" };
    await hostel.put(`/api/leaves/${first.body.id}`, rejected, hostel.adminToken);
    assert.equal((await send({})).status, 201);
  });
});
