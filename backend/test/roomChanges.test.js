// Runs against a real SQL Server, see database.test.js.
const assert = require("node:assert/strict");
const { after, before, beforeEach, describe, it } = require("node:test");
const { startHostel } = require("../testing/hostel");

const options = { skip: process.env.HOSTEL_DB_TESTS === "1" ? false : "set HOSTEL_DB_TESTS=1 to run" };
const URL = "/api/student/room-changes";
const REASON = "The room is too noisy to study";

describe("room change requests", options, () => {
  let hostel;
  before(async () => {
    hostel = await startHostel();
  });
  after(() => hostel?.stop());
  beforeEach(() => hostel.query("UPDATE Students SET Room_id = NULL; UPDATE Room SET Current_Occupancy = 0"));

  const roomId = async (number) =>
    (await hostel.query(`SELECT Room_id AS id FROM Room WHERE Room_Number = '${number}'`))[0].id;
  const living = async (number) => {
    const student = await hostel.addStudent();
    const id = await roomId(number);
    await hostel.query(`
      UPDATE Students SET Room_id = ${id} WHERE Student_id = ${student.id};
      UPDATE Room SET Current_Occupancy = Current_Occupancy + 1 WHERE Room_id = ${id};
    `);
    return student;
  };
  const ask = async (student, category = "single") => {
    const reply = await hostel.post(URL, { category, reason: REASON }, student.token);
    assert.equal(reply.status, 201, reply.body.message);
    return reply.body.id;
  };
  const decide = (id, body) => hostel.put(`/api/room-changes/${id}`, body, hostel.adminToken);
  const roomOf = async (student) =>
    (await hostel.query(`
      SELECT r.Room_Number AS number FROM Students s LEFT JOIN Room r ON r.Room_id = s.Room_id
      WHERE s.Student_id = ${student.id}
    `))[0].number;
  const occupancy = async (number) =>
    (await hostel.query(`SELECT Current_Occupancy AS n FROM Room WHERE Room_Number = '${number}'`))[0].n;

  it("shows the student's room and the free beds of each kind", async () => {
    const student = await living("D-201");
    const { body } = await hostel.get(URL, student.token);
    assert.equal(body.room.room_number, "D-201");
    assert.equal(body.room.category, "double");
    // 6 single rooms; 5 other double rooms with 2 beds; the own room does not count.
    assert.deepEqual(body.categories.map((item) => [item.category, item.free_beds]), [
      ["single", 6],
      ["double", 10],
      ["triple", 15],
      ["shared", 30],
    ]);
    assert.deepEqual(body.requests, []);
  });

  it("moves the student and both bed counts when it is approved", async () => {
    const student = await living("D-201");
    const reply = await decide(await ask(student), { status: "Approved", note: "Move on Friday" });
    assert.equal(reply.status, 200, reply.body.message);
    assert.equal(reply.body.status, "Approved");
    assert.equal(reply.body.from_room_number, "D-201");
    assert.equal(reply.body.given_room_number, "S-101");
    assert.equal(reply.body.admin_note, "Move on Friday");
    assert.equal(await roomOf(student), "S-101");
    assert.equal(await occupancy("D-201"), 0);
    assert.equal(await occupancy("S-101"), 1);
  });

  it("lets the admin choose the room, but not a full one or the same one", async () => {
    const student = await living("D-201");
    await living("S-103");
    const id = await ask(student);
    assert.equal((await decide(id, { status: "Approved", room_id: await roomId("S-103") })).status, 409);
    assert.equal((await decide(id, { status: "Approved", room_id: await roomId("D-201") })).status, 400);
    assert.equal(await roomOf(student), "D-201");
    assert.equal((await decide(id, { status: "Approved", room_id: await roomId("T-302") })).status, 200);
    assert.equal(await roomOf(student), "T-302");
  });

  it("keeps the room when it is rejected, and allows a new request", async () => {
    const student = await living("D-202");
    const reply = await decide(await ask(student), { status: "Rejected", note: "Exam week" });
    assert.equal(reply.body.status, "Rejected");
    assert.equal(await roomOf(student), "D-202");
    await ask(student, "shared");
  });

  it("takes one open request per student, also when two arrive together", async () => {
    const student = await living("D-203");
    const send = () => hostel.post(URL, { category: "single", reason: REASON }, student.token);
    const replies = await Promise.all([send(), send(), send()]);
    assert.deepEqual(replies.map((reply) => reply.status).sort(), [201, 409, 409]);
  });

  it("gives the last bed to one student only", async () => {
    const students = [await living("D-201"), await living("D-202"), await living("D-203")];
    const ids = [];
    for (const student of students) ids.push(await ask(student));
    const room_id = await roomId("S-106");
    const replies = await Promise.all(ids.map((id) => decide(id, { status: "Approved", room_id })));
    assert.deepEqual(replies.map((reply) => reply.status).sort(), [200, 409, 409]);
    assert.equal(await occupancy("S-106"), 1);
    const open = await hostel.get("/api/room-changes?status=pending", hostel.adminToken);
    const stillOpen = open.body.requests.filter((request) => ids.includes(request.id));
    assert.equal(stillOpen.length, 2);
  });

  it("says so when no room of that kind is free", async () => {
    const student = await living("D-201");
    for (let number = 101; number <= 106; number += 1) await living(`S-${number}`);
    const id = await ask(student);
    const reply = await decide(id, { status: "Approved" });
    assert.equal(reply.status, 409);
    assert.match(reply.body.message, /No single room/);
    assert.equal(await roomOf(student), "D-201");
  });

  it("can be cancelled by its own student, once, and then not decided", async () => {
    const student = await living("D-204");
    const other = await living("D-205");
    const id = await ask(student);
    assert.equal((await hostel.remove(`${URL}/${id}`, other.token)).status, 404);
    assert.equal((await hostel.remove(`${URL}/${id}`, student.token)).body.status, "Cancelled");
    assert.equal((await hostel.remove(`${URL}/${id}`, student.token)).status, 409);
    assert.equal((await decide(id, { status: "Approved" })).status, 409);
    assert.equal(await roomOf(student), "D-204");
  });

  it("refuses bad input and the wrong role", async () => {
    const homeless = await hostel.addStudent();
    const student = await living("D-206");
    const send = (body, token = student.token) => hostel.post(URL, body, token).then((reply) => reply.status);
    assert.equal(await send({ category: "single", reason: REASON }, homeless.token), 409);
    assert.equal(await send({ category: "castle", reason: REASON }), 400);
    assert.equal(await send({ category: "single", reason: "  no  " }), 400);
    assert.equal(await send({ category: "single", reason: "x".repeat(301) }), 400);
    assert.equal(await send({ category: "single", reason: REASON }, hostel.adminToken), 403);
    assert.equal(await send({ category: "single", reason: REASON }, ""), 401);
    assert.equal((await hostel.get("/api/room-changes", student.token)).status, 403);
    assert.equal((await hostel.get("/api/room-changes?status=odd", hostel.adminToken)).status, 400);
    assert.equal((await decide(await ask(student), { status: "Maybe" })).status, 400);
    assert.equal((await decide(999999, { status: "Approved" })).status, 404);
  });

  it("goes away with the student", async () => {
    const student = await living("D-201");
    const id = await ask(student);
    const reply = await hostel.remove(`/api/students/${student.id}`, hostel.adminToken);
    assert.equal(reply.status, 200, reply.body.message);
    assert.deepEqual(await hostel.query(`SELECT 1 AS x FROM Room_Change_Request WHERE Request_id = ${id}`), []);
  });
});
