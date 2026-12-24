const STUDENT_TABLE = "Students";

const studentSelectQuery = `
  SELECT
    s.Student_id AS id,
    s.Student_id AS student_id,
    s.Name AS name,
    s.Email AS email,
    s.PhoneNumber AS phone_number,
    s.Room_id AS room_id,
    r.Room_Number AS room_number,
    r.Type AS room_type,
    r.Capacity AS room_capacity,
    r.Current_Occupancy AS current_occupancy,
    hb.Block_Name AS block_name,
    s.Guardian_Contact AS guardian_contact,
    s.CreatedAt AS created_at,
    s.LastLogin AS last_login,
    (
      SELECT COUNT(*)
      FROM Payment p
      WHERE p.Student_id = s.Student_id
    ) AS payment_records,
    (
      SELECT ISNULL(SUM(p.Amount), 0)
      FROM Payment p
      WHERE p.Student_id = s.Student_id
    ) AS total_paid,
    CASE
      WHEN s.Room_id IS NULL THEN 'Pending Room Assignment'
      ELSE 'Active'
    END AS status
  FROM ${STUDENT_TABLE} s
  LEFT JOIN Room r ON r.Room_id = s.Room_id
  LEFT JOIN Hostel_Block hb ON hb.Block_id = r.Hostel_Block
`;

const roomSelectQuery = `
  SELECT
    r.Room_id AS id,
    r.Room_id AS room_id,
    r.Room_Number AS room_number,
    r.Capacity AS capacity,
    r.Current_Occupancy AS current_occupancy,
    r.Type AS type,
    r.Hostel_Block AS hostel_block_id,
    hb.Block_Name AS hostel_block,
    CASE
      WHEN r.Current_Occupancy >= r.Capacity THEN 'Full'
      WHEN r.Current_Occupancy = 0 THEN 'Available'
      ELSE 'Partial'
    END AS status
  FROM Room r
  LEFT JOIN Hostel_Block hb ON hb.Block_id = r.Hostel_Block
`;

const publicRoomShowcaseSelectQuery = `
  SELECT
    prs.Showcase_Room_id AS id,
    prs.Showcase_Room_id AS room_id,
    prs.Category AS category,
    prs.Room_Name AS title,
    prs.Capacity_Label AS capacity,
    prs.Price_Min AS price_min,
    prs.Price_Max AS price_max,
    prs.Price_Unit AS price_unit,
    CONCAT('$', prs.Price_Min, ' - $', prs.Price_Max, ' ', prs.Price_Unit) AS price_range,
    prs.Description AS description,
    prs.Image_Url AS image,
    prs.Is_Available AS is_available,
    CASE
      WHEN prs.Is_Available = 1 THEN 'Available'
      ELSE 'Unavailable'
    END AS availability_status,
    prs.Sort_Order AS sort_order
  FROM Public_Room_Showcase prs
`;

const studentRoomBookingSelectQuery = `
  SELECT
    sb.Booking_Transaction_id AS id,
    sb.Booking_Transaction_id AS booking_id,
    sb.Showcase_Room_id AS room_id,
    prs.Room_Name AS room_name,
    prs.Room_Name AS room_title,
    prs.Category AS room_category,
    CONCAT('$', prs.Price_Min, ' - $', prs.Price_Max, ' ', prs.Price_Unit) AS price_range,
    COALESCE(sb.Payment_id, p.Payment_id) AS payment_id,
    COALESCE(NULLIF(p.PaymentStatus, ''), p.Verification_Status, 'Pending') AS payment_status,
    sb.Amount AS amount,
    sb.Card_Brand AS card_brand,
    sb.Card_Last4 AS card_last4,
    sb.Allocated_Room_id AS allocated_room_id,
    r.Room_Number AS allocated_room_number,
    hb.Block_Name AS allocated_block_name,
    sb.Booked_At AS requested_at,
    sb.Booked_At AS booked_at,
    sb.Status AS status,
    sb.Status AS booking_status,
    COALESCE(p.VerifiedAt, p.Verified_At) AS payment_verified_at,
    COALESCE(p.VerifiedBy, p.Verified_By_Admin_Id) AS payment_verified_by_admin_id,
    CASE
      WHEN sb.Status = 'Approved'
           AND COALESCE(NULLIF(p.PaymentStatus, ''), p.Verification_Status, 'Pending') = 'Approved'
        THEN 'Completed'
      WHEN sb.Status = 'Rejected'
           OR COALESCE(NULLIF(p.PaymentStatus, ''), p.Verification_Status, 'Pending') = 'Rejected'
        THEN 'Rejected'
      WHEN sb.Status = 'Approved' THEN 'Awaiting Payment Verification'
      ELSE 'Pending'
    END AS workflow_status,
    s.Student_id AS student_id,
    s.Name AS student_name,
    s.Email AS student_email,
    s.PhoneNumber AS student_phone
  FROM Student_Room_Booking sb
  INNER JOIN Public_Room_Showcase prs ON prs.Showcase_Room_id = sb.Showcase_Room_id
  INNER JOIN ${STUDENT_TABLE} s ON s.Student_id = sb.Student_id
  LEFT JOIN Room r ON r.Room_id = sb.Allocated_Room_id
  LEFT JOIN Hostel_Block hb ON hb.Block_id = r.Hostel_Block
  OUTER APPLY (
    SELECT TOP 1
      p.Payment_id,
      p.PaymentStatus,
      p.Verification_Status,
      p.VerifiedBy,
      p.Verified_By_Admin_Id,
      p.VerifiedAt,
      p.Verified_At
    FROM Payment p
    WHERE p.Payment_id = sb.Payment_id
      OR p.Booking_Transaction_id = sb.Booking_Transaction_id
    ORDER BY
      CASE WHEN p.Payment_id = sb.Payment_id THEN 0 ELSE 1 END,
      p.Payment_Date DESC,
      p.Payment_id DESC
  ) p
`;

const blockSelectQuery = `
  SELECT
    hb.Block_id AS id,
    hb.Block_id AS block_id,
    hb.Block_Name AS block_name,
    hb.Total_Rooms AS total_rooms
  FROM Hostel_Block hb
`;

const paymentSelectQuery = `
  SELECT
    p.Payment_id AS id,
    p.Payment_id AS payment_id,
    COALESCE(sb.Booking_Transaction_id, p.Booking_Transaction_id) AS booking_id,
    p.Student_id AS student_id,
    s.Name AS student_name,
    s.Email AS student_email,
    p.Amount AS amount,
    p.Payment_Date AS payment_date,
    p.[Month] AS [month],
    LTRIM(RTRIM(COALESCE(NULLIF(p.PaymentStatus, ''), p.Verification_Status, 'Pending'))) AS payment_status,
    LTRIM(RTRIM(COALESCE(NULLIF(p.PaymentStatus, ''), p.Verification_Status, 'Pending'))) AS status,
    COALESCE(p.VerifiedBy, p.Verified_By_Admin_Id) AS verified_by_id,
    ISNULL(u.fullName, u.email) AS verified_by_name,
    u.Role AS verified_by_role,
    CASE
      WHEN u.Role = 'SuperAdmin' THEN 'Verified by super admin'
      WHEN COALESCE(p.VerifiedBy, p.Verified_By_Admin_Id) IS NOT NULL THEN 'Verified by admin'
      ELSE 'Pending verification'
    END AS verification_label,
    COALESCE(p.VerifiedAt, p.Verified_At) AS verified_at,
    p.Verification_Note AS verification_note,
    sb.Status AS booking_status,
    sb.Booked_At AS booking_requested_at,
    sb.Showcase_Room_id AS requested_room_id,
    prs.Room_Name AS room_title,
    prs.Category AS room_category,
    sb.Card_Brand AS card_brand,
    sb.Card_Last4 AS card_last4
  FROM Payment p
  LEFT JOIN ${STUDENT_TABLE} s ON s.Student_id = p.Student_id
  OUTER APPLY (
    SELECT TOP 1
      sb.Booking_Transaction_id,
      sb.Status,
      sb.Booked_At,
      sb.Showcase_Room_id,
      sb.Card_Brand,
      sb.Card_Last4
    FROM Student_Room_Booking sb
    WHERE sb.Payment_id = p.Payment_id
      OR (p.Booking_Transaction_id IS NOT NULL AND sb.Booking_Transaction_id = p.Booking_Transaction_id)
    ORDER BY
      CASE WHEN sb.Payment_id = p.Payment_id THEN 0 ELSE 1 END,
      sb.Booked_At DESC,
      sb.Booking_Transaction_id DESC
  ) sb
  LEFT JOIN Public_Room_Showcase prs ON prs.Showcase_Room_id = sb.Showcase_Room_id
  LEFT JOIN Users u ON u.id = COALESCE(p.VerifiedBy, p.Verified_By_Admin_Id)
`;

const messSelectQuery = `
  SELECT
    [Day] AS id,
    [Day] AS [day],
    MAX(CASE WHEN Meal_type = 'Breakfast' THEN Items END) AS breakfast,
    MAX(CASE WHEN Meal_type = 'Lunch' THEN Items END) AS lunch,
    MAX(CASE WHEN Meal_type = 'Dinner' THEN Items END) AS dinner
  FROM Mess_Menu
  GROUP BY [Day]
`;

const bookingSelectQuery = `
  SELECT
    sb.Booking_Transaction_id AS id,
    sb.Booking_Transaction_id AS booking_transaction_id,
    sb.Student_id AS student_id,
    s.Name AS student_name,
    s.Email AS student_email,
    s.PhoneNumber AS student_phone,
    sb.Showcase_Room_id AS showcase_room_id,
    prs.Room_Name AS requested_room_name,
    prs.Category AS requested_room_category,
    sb.Allocated_Room_id AS allocated_room_id,
    r.Room_Number AS allocated_room_number,
    r.Type AS allocated_room_type,
    hb.Block_Name AS allocated_block_name,
    COALESCE(sb.Payment_id, p.Payment_id) AS payment_id,
    sb.Amount AS amount,
    sb.Card_Brand AS card_brand,
    sb.Card_Last4 AS card_last4,
    sb.Status AS status,
    LTRIM(RTRIM(COALESCE(NULLIF(p.PaymentStatus, ''), p.Verification_Status, 'Pending'))) AS payment_status,
    COALESCE(p.VerifiedAt, p.Verified_At) AS payment_verified_at,
    COALESCE(p.VerifiedBy, p.Verified_By_Admin_Id) AS payment_verified_by_admin_id,
    ISNULL(u.fullName, u.email) AS payment_verified_by_name,
    p.Verification_Note AS payment_verification_note,
    CASE
      WHEN sb.Status = 'Approved'
           AND COALESCE(NULLIF(p.PaymentStatus, ''), p.Verification_Status, 'Pending') = 'Approved'
        THEN 'Completed'
      WHEN sb.Status = 'Rejected'
           OR COALESCE(NULLIF(p.PaymentStatus, ''), p.Verification_Status, 'Pending') = 'Rejected'
        THEN 'Rejected'
      WHEN sb.Status = 'Approved' THEN 'Awaiting Payment Verification'
      ELSE 'Pending'
    END AS workflow_status,
    sb.Booked_At AS booked_at,
    p.Payment_Date AS payment_date,
    p.[Month] AS payment_month
  FROM Student_Room_Booking sb
  LEFT JOIN ${STUDENT_TABLE} s ON s.Student_id = sb.Student_id
  LEFT JOIN Public_Room_Showcase prs ON prs.Showcase_Room_id = sb.Showcase_Room_id
  LEFT JOIN Room r ON r.Room_id = sb.Allocated_Room_id
  LEFT JOIN Hostel_Block hb ON hb.Block_id = r.Hostel_Block
  OUTER APPLY (
    SELECT TOP 1
      p.Payment_id,
      p.PaymentStatus,
      p.Verification_Status,
      p.VerifiedAt,
      p.Verified_At,
      p.VerifiedBy,
      p.Verified_By_Admin_Id,
      p.Verification_Note,
      p.Payment_Date,
      p.[Month]
    FROM Payment p
    WHERE p.Payment_id = sb.Payment_id
      OR p.Booking_Transaction_id = sb.Booking_Transaction_id
    ORDER BY
      CASE WHEN p.Payment_id = sb.Payment_id THEN 0 ELSE 1 END,
      p.Payment_Date DESC,
      p.Payment_id DESC
  ) p
  LEFT JOIN Users u ON u.id = COALESCE(p.VerifiedBy, p.Verified_By_Admin_Id)
`;

module.exports = {
  STUDENT_TABLE,
  studentSelectQuery,
  roomSelectQuery,
  publicRoomShowcaseSelectQuery,
  studentRoomBookingSelectQuery,
  blockSelectQuery,
  paymentSelectQuery,
  messSelectQuery,
  bookingSelectQuery,
};
