// Runs the real API against a real SQL Server.
// These tests are skipped unless HOSTEL_DB_TESTS=1. They only use temporary
// databases that they create and drop themselves, never the one in DB_NAME.
const assert = require("node:assert/strict");
const { after, before, describe, it } = require("node:test");
const { startHostel } = require("../testing/hostel");

const options = { skip: process.env.HOSTEL_DB_TESTS === "1" ? false : "set HOSTEL_DB_TESTS=1 to run" };

const bookAndPay = async (hostel) => {
  const student = await hostel.addStudent();
  const rooms = await hostel.get("/api/public/rooms");
  assert.equal(rooms.status, 200);
  const list = Array.isArray(rooms.body) ? rooms.body : rooms.body.rooms;
  const room = list.find((item) => item.is_available);
  assert.ok(room, "a room card is available");

  const booked = await hostel.post("/api/student/bookings/checkout", { room_id: room.id }, student.token);
  assert.equal(booked.status, 201, booked.body.message);
  assert.equal(booked.body.payment.status, "Pending");

  const approved = await hostel.put(`/api/payments/${booked.body.payment.id}/verify`, {}, hostel.adminToken);
  assert.equal(approved.status, 200, approved.body.message);
  assert.equal(approved.body.workflowCompleted, true);

  const dashboard = await hostel.get("/api/student/dashboard", student.token);
  assert.ok(dashboard.body.profile.room_id, "the student has a room");
  return booked.body.payment.id;
};

describe("a database made from HostelDB.sql", options, () => {
  let hostel;
  before(async () => {
    // East of UTC, where a local midnight is still the day before in UTC.
    hostel = await startHostel({ timeZone: "Asia/Dhaka" });
  });
  after(() => hostel?.stop());

  it("lets a student book a room and an admin approve the payment", () => bookAndPay(hostel));

  it("does not reject the payment of a completed booking", async () => {
    const paymentId = await bookAndPay(hostel);
    const reply = await hostel.put(`/api/payments/${paymentId}/reject`, { reason: "Too late" }, hostel.adminToken);
    assert.equal(reply.status, 409);

    const payments = await hostel.get("/api/payments", hostel.adminToken);
    assert.equal(payments.body.find((payment) => (payment.id ?? payment.payment_id) === paymentId).status, "Approved");
  });

  it("rejects a payment that waits for review", async () => {
    const student = await hostel.addStudent();
    const waiting = await hostel.post(
      "/api/payments",
      { student_id: student.id, amount: 80, payment_date: "2026-02-01", month: "February 2026", status: "Pending" },
      hostel.adminToken
    );
    const reply = await hostel.put(`/api/payments/${waiting.body.id ?? waiting.body.payment_id}/reject`, { reason: "Wrong amount" }, hostel.adminToken);
    assert.equal(reply.status, 200, reply.body.message);
    assert.equal(reply.body.payment.status, "Rejected");
  });

  it("stores a payment added by an admin", async () => {
    const student = await hostel.addStudent();
    const saved = await hostel.post(
      "/api/payments",
      { student_id: student.id, amount: 120, payment_date: "2026-01-05", month: "January 2026" },
      hostel.adminToken
    );
    assert.equal(saved.status, 201, saved.body.message);
    assert.equal(saved.body.status, "Approved");
    assert.equal(saved.body.payment_date.slice(0, 10), "2026-01-05");
  });
});

describe("a database made from the older HostelDB.sql", options, () => {
  let hostel;
  before(async () => {
    hostel = await startHostel({
      prepare: (query) =>
        query(`
          DROP TABLE dbo.Room_Change_Request;
          DROP TABLE dbo.Payment;
          CREATE TABLE dbo.Payment (
            Payment_id INT IDENTITY(1,1) NOT NULL,
            Booking_Transaction_id INT NULL,
            Student_id INT NOT NULL,
            Amount INT NOT NULL,
            Payment_Date DATE NOT NULL,
            [Month] NVARCHAR(20) NOT NULL,
            PaymentStatus NVARCHAR(20) NOT NULL CONSTRAINT DF_Payment_Status DEFAULT 'Pending',
            VerifiedBy INT NULL,
            VerifiedAt DATETIME NULL,
            CreatedAt DATETIME NOT NULL CONSTRAINT DF_Payment_CreatedAt DEFAULT GETDATE(),
            CONSTRAINT PK_Payment PRIMARY KEY (Payment_id),
            CONSTRAINT CK_Payment_Amount CHECK (Amount > 0),
            CONSTRAINT CK_Payment_Status CHECK (PaymentStatus IN ('Pending', 'Verified', 'Rejected')),
            CONSTRAINT FK_Payment_Student FOREIGN KEY (Student_id) REFERENCES dbo.Students(Student_id),
            CONSTRAINT FK_Payment_VerifiedBy FOREIGN KEY (VerifiedBy) REFERENCES dbo.Users(id)
          );
          CREATE INDEX IX_Payment_Status ON dbo.Payment (PaymentStatus);
          INSERT INTO dbo.Students (Student_id, Name) VALUES (900, 'Earlier student');
          INSERT INTO dbo.Payment (Student_id, Amount, Payment_Date, [Month], PaymentStatus)
          VALUES (900, 50, '2026-01-01', 'January 2026', 'Verified');
        `),
    });
  });
  after(() => hostel?.stop());

  it("gets the room change table", async () => {
    const reply = await hostel.get("/api/room-changes", hostel.adminToken);
    assert.equal(reply.status, 200, reply.body.message);
    assert.deepEqual(reply.body.requests, []);
  });

  it("keeps its payments, with Verified read as Approved", async () => {
    const payments = await hostel.get("/api/payments", hostel.adminToken);
    assert.equal(payments.status, 200, payments.body.message);
    assert.deepEqual(
      payments.body.map((payment) => [payment.student_id, payment.amount, payment.status]),
      [[900, 50, "Approved"]]
    );
  });

  it("lets a student book a room and an admin approve the payment", () => bookAndPay(hostel));
});
