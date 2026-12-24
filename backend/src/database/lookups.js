const sql = require("mssql");
const { queryRows, queryOne } = require("./query");
const { studentSelectQuery, roomSelectQuery, publicRoomShowcaseSelectQuery, blockSelectQuery, paymentSelectQuery, messSelectQuery, bookingSelectQuery } = require("./selects");

const getStudentById = (studentId) =>
  queryOne(`${studentSelectQuery} WHERE s.Student_id = @id`, (request) =>
    request.input("id", sql.Int, studentId)
  );

const getRoomById = (roomId) =>
  queryOne(`${roomSelectQuery} WHERE r.Room_id = @id`, (request) =>
    request.input("id", sql.Int, roomId)
  );

const getPublicRoomById = (roomId) =>
  queryOne(`${publicRoomShowcaseSelectQuery} WHERE prs.Showcase_Room_id = @id`, (request) =>
    request.input("id", sql.Int, roomId)
  );

const getBlockById = (blockId) =>
  queryOne(`${blockSelectQuery} WHERE hb.Block_id = @id`, (request) =>
    request.input("id", sql.Int, blockId)
  );

const getPaymentById = (paymentId) =>
  queryOne(`${paymentSelectQuery} WHERE p.Payment_id = @id`, (request) =>
    request.input("id", sql.Int, paymentId)
  );

const getBookingById = (bookingId) =>
  queryOne(`${bookingSelectQuery} WHERE sb.Booking_Transaction_id = @id`, (request) =>
    request.input("id", sql.Int, bookingId)
  );

const getBookingByPaymentId = (paymentId) =>
  queryOne(
    `
      ${bookingSelectQuery}
      WHERE sb.Payment_id = @paymentId
         OR sb.Booking_Transaction_id = (
              SELECT TOP 1 Booking_Transaction_id
              FROM Payment
              WHERE Payment_id = @paymentId
            )
      ORDER BY sb.Booked_At DESC, sb.Booking_Transaction_id DESC
    `,
    (request) => request.input("paymentId", sql.Int, paymentId)
  );

const getStudentBookingsByStudentId = (studentId) =>
  queryRows(
    `${bookingSelectQuery} WHERE sb.Student_id = @studentId ORDER BY sb.Booked_At DESC, sb.Booking_Transaction_id DESC`,
    (request) => request.input("studentId", sql.Int, studentId)
  );

const getMessDayById = (day) =>
  queryOne(`${messSelectQuery} HAVING [Day] = @day`, (request) =>
    request.input("day", sql.NVarChar(20), day)
  );

const getRoommateProfilesByStudentId = (studentId) =>
  queryRows(
    `
      SELECT
        Roommate_Profile_id AS id,
        Roommate_Name AS name,
        Room_id AS room_id,
        Created_At AS created_at
      FROM Student_Roommate_Profile
      WHERE Student_id = @studentId
      ORDER BY Roommate_Profile_id ASC
    `,
    (request) => request.input("studentId", sql.Int, studentId)
  );

module.exports = {
  getStudentById,
  getRoomById,
  getPublicRoomById,
  getBlockById,
  getPaymentById,
  getBookingById,
  getBookingByPaymentId,
  getStudentBookingsByStudentId,
  getMessDayById,
  getRoommateProfilesByStudentId,
};
