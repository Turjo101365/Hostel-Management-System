const sql = require("mssql");
const { parsePositiveInt } = require("../utils/values");
const { queryRows, queryOne } = require("../database/query");
const { studentRoomBookingSelectQuery, paymentSelectQuery } = require("../database/selects");
const { getStudentBookingsByStudentId, getRoommateProfilesByStudentId } = require("../database/lookups");
const { ensureStudentsTable } = require("../database/studentsTable");
const { ensurePublicRoomShowcaseTable } = require("../database/publicRoomsTable");
const { reseedRoommatesForStudent } = require("../services/roommates");
const { getStudentAuthProfileById } = require("./studentAuth");

const getStudentDashboard = async (req, res) => {
  await ensureStudentsTable();
  await ensurePublicRoomShowcaseTable();

  const studentId = parsePositiveInt(req.user?.id);

  if (!studentId) {
    res.status(401).json({ message: "Student authentication is required." });
    return;
  }

  const profile = await getStudentAuthProfileById(studentId);

  if (!profile) {
    res.status(404).json({ message: "Student account not found." });
    return;
  }

  const [paymentSummary, recentPayments, currentRoommateProfiles, studentBookings, studentBookingRequests] =
    await Promise.all([
      queryOne(
        `
          SELECT
            COUNT(*) AS payment_records,
            ISNULL(SUM(Amount), 0) AS total_paid
          FROM Payment
          WHERE Student_id = @studentId
        `,
        (request) => request.input("studentId", sql.Int, studentId)
      ),
      queryRows(
        `${paymentSelectQuery} WHERE p.Student_id = @studentId ORDER BY p.Payment_Date DESC, p.Payment_id DESC`,
        (request) => request.input("studentId", sql.Int, studentId)
      ),
      getRoommateProfilesByStudentId(studentId),
      getStudentBookingsByStudentId(studentId),
      queryRows(
        `
          ${studentRoomBookingSelectQuery}
          WHERE sb.Student_id = @studentId
          ORDER BY sb.Booked_At DESC, sb.Booking_Transaction_id DESC
        `,
        (request) => request.input("studentId", sql.Int, studentId)
      ),
    ]);

  const roommateProfiles =
    profile.room_id && Number(profile.room_capacity || 0) > 1 && currentRoommateProfiles.length === 0
      ? await reseedRoommatesForStudent(studentId, profile.room_id)
      : currentRoommateProfiles;

  const roommateCount = profile.room_id ? Number(roommateProfiles.length || 0) : 0;
  const simulatedOccupancy = profile.room_id
    ? Math.min(Number(profile.room_capacity || 0), 1 + roommateCount)
    : 0;
  const pendingBookingCount = studentBookingRequests.filter(
    (booking) => booking.status === "Pending"
  ).length;
  const pendingPaymentCount = studentBookingRequests.filter(
    (booking) => booking.payment_status === "Pending"
  ).length;
  const completedApprovalRequests = studentBookingRequests.filter(
    (booking) =>
      booking.status === "Approved" && booking.payment_status === "Approved"
  );
  const workflowNotifications = completedApprovalRequests.slice(0, 3).map((booking) => ({
    booking_id: booking.booking_id,
    title: booking.room_title,
    message: "Your room booking and payment have both been approved.",
    approved_at: booking.payment_verified_at || booking.requested_at,
  }));

  res.json({
    profile: {
      ...profile,
      current_occupancy: simulatedOccupancy,
    },
    summary: {
      paymentRecords: Number(paymentSummary?.payment_records || 0),
      totalPaid: Number(paymentSummary?.total_paid || 0),
      totalLeaves: 0,
      pendingLeaves: 0,
      approvedLeaves: 0,
      bookingRequests: studentBookingRequests.length,
      pendingBookings: pendingBookingCount,
      pendingPaymentVerifications: pendingPaymentCount,
      completedApprovals: completedApprovalRequests.length,
      roommates: roommateCount,
    },
    recentPayments: recentPayments.slice(0, 5),
    recentLeaveRequests: [],
    recentRoomBookings: studentBookingRequests.slice(0, 5),
    workflowNotifications,
    roommateProfiles,
    bookings: studentBookings,
  });
};

module.exports = {
  getStudentDashboard,
};
