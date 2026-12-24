const sql = require("mssql");
const { PUBLIC_ROOM_IMAGE_PATCHES, buildPublicRoomSeedRows } = require("../data/publicRooms");
const { getPool } = require("./pool");
const { executeQuery, queryOne } = require("./query");
const { ensureStudentsTable } = require("./studentsTable");

let publicRoomShowcaseEnsured = false;

const ensurePublicRoomShowcaseTable = async () => {
  if (publicRoomShowcaseEnsured) {
    return;
  }

  await ensureStudentsTable();

  const pool = await getPool();

  await pool.request().query(`
    IF OBJECT_ID('dbo.Visitor', 'U') IS NOT NULL
    BEGIN
      DROP TABLE dbo.Visitor;
    END;

    IF OBJECT_ID('dbo.Room_Booking_Request', 'U') IS NOT NULL
    BEGIN
      DROP TABLE dbo.Room_Booking_Request;
    END;

    IF OBJECT_ID('dbo.Public_Room_Showcase', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.Public_Room_Showcase (
        Showcase_Room_id INT NOT NULL,
        Category NVARCHAR(20) NOT NULL,
        Room_Name NVARCHAR(120) NOT NULL,
        Capacity_Label NVARCHAR(40) NOT NULL,
        Price_Min INT NOT NULL,
        Price_Max INT NOT NULL,
        Price_Unit NVARCHAR(50) NOT NULL CONSTRAINT DF_Public_Room_Showcase_Price_Unit DEFAULT '/ month',
        Description NVARCHAR(400) NOT NULL,
        Image_Url NVARCHAR(600) NOT NULL,
        Is_Available BIT NOT NULL CONSTRAINT DF_Public_Room_Showcase_Is_Available DEFAULT 1,
        Sort_Order INT NOT NULL CONSTRAINT DF_Public_Room_Showcase_Sort_Order DEFAULT 1,
        Created_At DATETIME NOT NULL CONSTRAINT DF_Public_Room_Showcase_Created_At DEFAULT GETDATE(),
        CONSTRAINT PK_Public_Room_Showcase PRIMARY KEY (Showcase_Room_id),
        CONSTRAINT CK_Public_Room_Showcase_Category CHECK (Category IN ('single', 'double', 'triple', 'shared')),
        CONSTRAINT CK_Public_Room_Showcase_Price CHECK (Price_Min > 0 AND Price_Max >= Price_Min)
      );

      CREATE INDEX IX_Public_Room_Showcase_Category_Sort
      ON dbo.Public_Room_Showcase (Category, Sort_Order);
    END;

    IF OBJECT_ID('dbo.Payment', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.Payment (
        Payment_id INT NOT NULL,
        Student_id INT NOT NULL,
        Amount INT NOT NULL,
        Payment_Date DATE NOT NULL,
        [Month] NVARCHAR(20) NOT NULL,
        PaymentStatus NVARCHAR(20) NOT NULL
          CONSTRAINT DF_Payment_PaymentStatus DEFAULT 'Pending',
        VerifiedBy INT NULL,
        VerifiedAt DATETIME NULL,
        Verification_Status NVARCHAR(20) NOT NULL
          CONSTRAINT DF_Payment_Verification_Status DEFAULT 'Pending',
        Verified_By_Admin_Id INT NULL,
        Verified_At DATETIME NULL,
        Verification_Note NVARCHAR(250) NULL,
        CONSTRAINT PK_Payment PRIMARY KEY (Payment_id),
        CONSTRAINT CK_Payment_Amount CHECK (Amount > 0),
        CONSTRAINT CK_Payment_Verification_Status CHECK (Verification_Status IN ('Pending', 'Approved', 'Rejected')),
        CONSTRAINT FK_Payment_Student FOREIGN KEY (Student_id)
          REFERENCES dbo.Students(Student_id)
      );
    END;

    IF OBJECT_ID('dbo.Student_Room_Booking', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.Student_Room_Booking (
        Booking_Transaction_id INT IDENTITY(1,1) NOT NULL,
        Student_id INT NOT NULL,
        Showcase_Room_id INT NOT NULL,
        Allocated_Room_id INT NULL,
        Payment_id INT NULL,
        Amount INT NOT NULL,
        Card_Brand NVARCHAR(30) NULL,
        Card_Last4 NVARCHAR(4) NULL,
        Status NVARCHAR(20) NOT NULL CONSTRAINT DF_Student_Room_Booking_Status DEFAULT 'Pending',
        Booked_At DATETIME NOT NULL CONSTRAINT DF_Student_Room_Booking_Booked_At DEFAULT GETDATE(),
        CONSTRAINT PK_Student_Room_Booking PRIMARY KEY (Booking_Transaction_id),
        CONSTRAINT FK_Student_Room_Booking_Student FOREIGN KEY (Student_id)
          REFERENCES dbo.Students(Student_id),
        CONSTRAINT FK_Student_Room_Booking_Showcase FOREIGN KEY (Showcase_Room_id)
          REFERENCES dbo.Public_Room_Showcase(Showcase_Room_id),
        CONSTRAINT FK_Student_Room_Booking_AllocatedRoom FOREIGN KEY (Allocated_Room_id)
          REFERENCES dbo.Room(Room_id),
        CONSTRAINT CK_Student_Room_Booking_Status CHECK (Status IN ('Pending', 'Approved', 'Rejected'))
      );

      CREATE INDEX IX_Student_Room_Booking_Student
      ON dbo.Student_Room_Booking (Student_id, Booked_At DESC);
    END;

    IF COL_LENGTH('dbo.Student_Room_Booking', 'Allocated_Room_id') IS NOT NULL
    BEGIN
      ALTER TABLE dbo.Student_Room_Booking ALTER COLUMN Allocated_Room_id INT NULL;
    END;

    IF COL_LENGTH('dbo.Student_Room_Booking', 'Payment_id') IS NULL
    BEGIN
      ALTER TABLE dbo.Student_Room_Booking ADD Payment_id INT NULL;
    END;

    IF COL_LENGTH('dbo.Student_Room_Booking', 'Card_Brand') IS NULL
    BEGIN
      ALTER TABLE dbo.Student_Room_Booking ADD Card_Brand NVARCHAR(30) NULL;
    END;

    IF COL_LENGTH('dbo.Student_Room_Booking', 'Card_Last4') IS NULL
    BEGIN
      ALTER TABLE dbo.Student_Room_Booking ADD Card_Last4 NVARCHAR(4) NULL;
    END;

    IF COL_LENGTH('dbo.Student_Room_Booking', 'Status') IS NOT NULL
    BEGIN
      UPDATE dbo.Student_Room_Booking
      SET Status = 'Approved'
      WHERE Status = 'Completed';
    END;

    IF NOT EXISTS (
      SELECT 1
      FROM sys.check_constraints
      WHERE name = 'CK_Student_Room_Booking_Status'
        AND parent_object_id = OBJECT_ID('dbo.Student_Room_Booking')
    )
    BEGIN
      ALTER TABLE dbo.Student_Room_Booking
      ADD CONSTRAINT CK_Student_Room_Booking_Status
      CHECK (Status IN ('Pending', 'Approved', 'Rejected'));
    END;

    IF NOT EXISTS (
      SELECT 1
      FROM sys.indexes
      WHERE object_id = OBJECT_ID('dbo.Student_Room_Booking')
        AND name = 'IX_Student_Room_Booking_Student'
    )
    BEGIN
      CREATE INDEX IX_Student_Room_Booking_Student
      ON dbo.Student_Room_Booking (Student_id, Booked_At DESC);
    END;

    IF COL_LENGTH('dbo.Payment', 'Verification_Status') IS NULL
    BEGIN
      ALTER TABLE dbo.Payment ADD Verification_Status NVARCHAR(20) NULL;
    END;

    IF COL_LENGTH('dbo.Payment', 'Verified_By_Admin_Id') IS NULL
    BEGIN
      ALTER TABLE dbo.Payment ADD Verified_By_Admin_Id INT NULL;
    END;

    IF COL_LENGTH('dbo.Payment', 'Verified_At') IS NULL
    BEGIN
      ALTER TABLE dbo.Payment ADD Verified_At DATETIME NULL;
    END;

    IF COL_LENGTH('dbo.Payment', 'Verification_Note') IS NULL
    BEGIN
      ALTER TABLE dbo.Payment ADD Verification_Note NVARCHAR(250) NULL;
    END;

    IF COL_LENGTH('dbo.Payment', 'PaymentStatus') IS NULL
    BEGIN
      ALTER TABLE dbo.Payment ADD PaymentStatus NVARCHAR(20) NULL;
    END;

    IF COL_LENGTH('dbo.Payment', 'VerifiedBy') IS NULL
    BEGIN
      ALTER TABLE dbo.Payment ADD VerifiedBy INT NULL;
    END;

    IF COL_LENGTH('dbo.Payment', 'VerifiedAt') IS NULL
    BEGIN
      ALTER TABLE dbo.Payment ADD VerifiedAt DATETIME NULL;
    END;

    IF COL_LENGTH('dbo.Payment', 'Booking_Transaction_id') IS NULL
    BEGIN
      ALTER TABLE dbo.Payment ADD Booking_Transaction_id INT NULL;
    END;
  `);

  // SQL Server checks the column names of a whole batch before it runs it, so
  // everything that reads the columns added above has to be sent on its own.
  await pool.request().query(`
    IF COL_LENGTH('dbo.Payment', 'Booking_Transaction_id') IS NOT NULL
    BEGIN
      EXEC sp_executesql N'
        UPDATE p
        SET Booking_Transaction_id = sb.Booking_Transaction_id
        FROM dbo.Payment p
        INNER JOIN dbo.Student_Room_Booking sb ON sb.Payment_id = p.Payment_id
        WHERE p.Booking_Transaction_id IS NULL;
      ';

      EXEC sp_executesql N'
        UPDATE sb
        SET Payment_id = p.Payment_id
        FROM dbo.Student_Room_Booking sb
        INNER JOIN dbo.Payment p ON p.Booking_Transaction_id = sb.Booking_Transaction_id
        WHERE sb.Payment_id IS NULL;
      ';
    END;

    ;WITH PendingPaymentApprovedBooking AS (
      SELECT
        sb.Booking_Transaction_id,
        sb.Student_id,
        sb.Allocated_Room_id
      FROM dbo.Student_Room_Booking sb
      LEFT JOIN dbo.Payment p ON p.Payment_id = sb.Payment_id
      WHERE sb.Status = 'Approved'
        AND sb.Allocated_Room_id IS NOT NULL
        AND COALESCE(NULLIF(p.PaymentStatus, ''), p.Verification_Status, 'Pending') = 'Pending'
    )
    UPDATE sb
    SET Status = 'Pending',
        Allocated_Room_id = NULL
    FROM dbo.Student_Room_Booking sb
    INNER JOIN PendingPaymentApprovedBooking inconsistent
      ON inconsistent.Booking_Transaction_id = sb.Booking_Transaction_id;

    UPDATE s
    SET Room_id = NULL
    FROM dbo.Students s
    WHERE s.Room_id IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM dbo.Student_Room_Booking sb
        LEFT JOIN dbo.Payment p ON p.Payment_id = sb.Payment_id
        WHERE sb.Student_id = s.Student_id
          AND sb.Status = 'Pending'
          AND sb.Allocated_Room_id = s.Room_id
          AND COALESCE(NULLIF(p.PaymentStatus, ''), p.Verification_Status, 'Pending') = 'Pending'
      )
      AND NOT EXISTS (
        SELECT 1
        FROM dbo.Student_Room_Booking sb
        LEFT JOIN dbo.Payment p ON p.Payment_id = sb.Payment_id
        WHERE sb.Student_id = s.Student_id
          AND sb.Status = 'Approved'
          AND sb.Allocated_Room_id = s.Room_id
          AND COALESCE(NULLIF(p.PaymentStatus, ''), p.Verification_Status, 'Pending') = 'Approved'
      );

    DECLARE @hasPaymentStatus BIT = CASE WHEN COL_LENGTH('dbo.Payment', 'PaymentStatus') IS NOT NULL THEN 1 ELSE 0 END;
    DECLARE @hasVerificationStatus BIT = CASE WHEN COL_LENGTH('dbo.Payment', 'Verification_Status') IS NOT NULL THEN 1 ELSE 0 END;
    DECLARE @hasVerifiedBy BIT = CASE WHEN COL_LENGTH('dbo.Payment', 'VerifiedBy') IS NOT NULL THEN 1 ELSE 0 END;
    DECLARE @hasVerifiedByAdminId BIT = CASE WHEN COL_LENGTH('dbo.Payment', 'Verified_By_Admin_Id') IS NOT NULL THEN 1 ELSE 0 END;

    IF EXISTS (
      SELECT 1
      FROM sys.check_constraints
      WHERE name = 'CK_Payment_Status'
        AND parent_object_id = OBJECT_ID('dbo.Payment')
        AND definition NOT LIKE '%Approved%'
    )
    BEGIN
      ALTER TABLE dbo.Payment DROP CONSTRAINT CK_Payment_Status;
    END;

    IF @hasPaymentStatus = 1
    BEGIN
      DECLARE @paymentStatusSql NVARCHAR(MAX) = N'UPDATE p SET PaymentStatus = CASE ';

      IF @hasPaymentStatus = 1
        SET @paymentStatusSql += N'WHEN p.PaymentStatus IN (''Pending'', ''Approved'', ''Rejected'') THEN p.PaymentStatus ';

      IF @hasPaymentStatus = 1
        SET @paymentStatusSql += N'WHEN p.PaymentStatus = ''Verified'' THEN ''Approved'' ';

      IF @hasVerificationStatus = 1
        SET @paymentStatusSql += N'WHEN p.Verification_Status IN (''Pending'', ''Approved'', ''Rejected'') THEN p.Verification_Status ';

      IF @hasVerificationStatus = 1
        SET @paymentStatusSql += N'WHEN p.Verification_Status = ''Verified'' THEN ''Approved'' ';

      SET @paymentStatusSql += N'WHEN EXISTS (
            SELECT 1
            FROM dbo.Student_Room_Booking sb
            WHERE sb.Payment_id = p.Payment_id
              AND sb.Status = ''Rejected''
          ) THEN ''Rejected'' ';
      SET @paymentStatusSql += N'WHEN EXISTS (
            SELECT 1
            FROM dbo.Student_Room_Booking sb
            WHERE sb.Payment_id = p.Payment_id
              AND sb.Status = ''Approved''
          ) THEN ''Approved'' ';
      SET @paymentStatusSql += N'ELSE ''Pending'' END FROM dbo.Payment p;';

      EXEC sp_executesql @paymentStatusSql;
      IF COLUMNPROPERTY(OBJECT_ID('dbo.Payment'), 'PaymentStatus', 'AllowsNull') = 1
        EXEC sp_executesql N'ALTER TABLE dbo.Payment ALTER COLUMN PaymentStatus NVARCHAR(20) NOT NULL;';
    END;

    IF @hasVerificationStatus = 1
    BEGIN
      DECLARE @verificationStatusSql NVARCHAR(MAX) = N'UPDATE p SET Verification_Status = CASE ';

      IF @hasPaymentStatus = 1
        SET @verificationStatusSql += N'WHEN p.PaymentStatus IN (''Pending'', ''Approved'', ''Rejected'') THEN p.PaymentStatus ';

      IF @hasPaymentStatus = 1
        SET @verificationStatusSql += N'WHEN p.PaymentStatus = ''Verified'' THEN ''Approved'' ';

      IF @hasVerificationStatus = 1
        SET @verificationStatusSql += N'WHEN p.Verification_Status IN (''Pending'', ''Approved'', ''Rejected'') THEN p.Verification_Status ';

      IF @hasVerificationStatus = 1
        SET @verificationStatusSql += N'WHEN p.Verification_Status = ''Verified'' THEN ''Approved'' ';

      SET @verificationStatusSql += N'WHEN EXISTS (
            SELECT 1
            FROM dbo.Student_Room_Booking sb
            WHERE sb.Payment_id = p.Payment_id
              AND sb.Status = ''Rejected''
          ) THEN ''Rejected'' ';
      SET @verificationStatusSql += N'WHEN EXISTS (
            SELECT 1
            FROM dbo.Student_Room_Booking sb
            WHERE sb.Payment_id = p.Payment_id
              AND sb.Status = ''Approved''
          ) THEN ''Approved'' ';
      SET @verificationStatusSql += N'ELSE ''Pending'' END FROM dbo.Payment p;';

      EXEC sp_executesql @verificationStatusSql;
      IF COLUMNPROPERTY(OBJECT_ID('dbo.Payment'), 'Verification_Status', 'AllowsNull') = 1
        EXEC sp_executesql N'ALTER TABLE dbo.Payment ALTER COLUMN Verification_Status NVARCHAR(20) NOT NULL;';
    END;

    IF @hasPaymentStatus = 1
    BEGIN
      IF NOT EXISTS (
        SELECT 1
        FROM sys.check_constraints
        WHERE name = 'CK_Payment_PaymentStatus'
          AND parent_object_id = OBJECT_ID('dbo.Payment')
      )
      BEGIN
        EXEC sp_executesql N'ALTER TABLE dbo.Payment ADD CONSTRAINT CK_Payment_PaymentStatus CHECK (PaymentStatus IN (''Pending'', ''Approved'', ''Rejected''));';
      END;

      IF NOT EXISTS (
        SELECT 1
        FROM sys.default_constraints
        WHERE parent_object_id = OBJECT_ID('dbo.Payment')
          AND parent_column_id = COLUMNPROPERTY(OBJECT_ID('dbo.Payment'), 'PaymentStatus', 'ColumnId')
      )
      BEGIN
        EXEC sp_executesql N'ALTER TABLE dbo.Payment ADD CONSTRAINT DF_Payment_PaymentStatus DEFAULT ''Pending'' FOR PaymentStatus;';
      END;

      IF NOT EXISTS (
        SELECT 1
        FROM sys.indexes
        WHERE object_id = OBJECT_ID('dbo.Payment')
          AND name = 'IX_Payment_PaymentStatus'
      )
      BEGIN
        EXEC sp_executesql N'CREATE INDEX IX_Payment_PaymentStatus ON dbo.Payment (PaymentStatus, Payment_Date DESC, Payment_id DESC);';
      END;
    END;

    IF @hasVerificationStatus = 1
    BEGIN
      IF NOT EXISTS (
        SELECT 1
        FROM sys.check_constraints
        WHERE name = 'CK_Payment_Verification_Status'
          AND parent_object_id = OBJECT_ID('dbo.Payment')
      )
      BEGIN
        EXEC sp_executesql N'ALTER TABLE dbo.Payment ADD CONSTRAINT CK_Payment_Verification_Status CHECK (Verification_Status IN (''Pending'', ''Approved'', ''Rejected''));';
      END;

      IF NOT EXISTS (
        SELECT 1
        FROM sys.default_constraints
        WHERE parent_object_id = OBJECT_ID('dbo.Payment')
          AND parent_column_id = COLUMNPROPERTY(OBJECT_ID('dbo.Payment'), 'Verification_Status', 'ColumnId')
      )
      BEGIN
        EXEC sp_executesql N'ALTER TABLE dbo.Payment ADD CONSTRAINT DF_Payment_Verification_Status DEFAULT ''Pending'' FOR Verification_Status;';
      END;

      IF NOT EXISTS (
        SELECT 1
        FROM sys.indexes
        WHERE object_id = OBJECT_ID('dbo.Payment')
          AND name = 'IX_Payment_Verification_Status'
      )
      BEGIN
        EXEC sp_executesql N'CREATE INDEX IX_Payment_Verification_Status ON dbo.Payment (Verification_Status, Payment_Date DESC, Payment_id DESC);';
      END;
    END;

    IF @hasVerifiedByAdminId = 1
    BEGIN
      IF NOT EXISTS (
        SELECT 1
        FROM sys.foreign_keys
        WHERE parent_object_id = OBJECT_ID('dbo.Payment')
          AND name = 'FK_Payment_Verified_By_Admin'
      )
      BEGIN
        EXEC sp_executesql N'ALTER TABLE dbo.Payment ADD CONSTRAINT FK_Payment_Verified_By_Admin FOREIGN KEY (Verified_By_Admin_Id) REFERENCES dbo.Users(id);';
      END;
    END;

    IF @hasVerifiedBy = 1
    BEGIN
      IF NOT EXISTS (
        SELECT 1
        FROM sys.foreign_keys
        WHERE parent_object_id = OBJECT_ID('dbo.Payment')
          AND name = 'FK_Payment_VerifiedBy'
      )
      BEGIN
        EXEC sp_executesql N'ALTER TABLE dbo.Payment ADD CONSTRAINT FK_Payment_VerifiedBy FOREIGN KEY (VerifiedBy) REFERENCES dbo.Users(id);';
      END;
    END;
  `);

  const existingShowcaseRows = await queryOne(
    "SELECT COUNT(*) AS total FROM Public_Room_Showcase"
  );

  if (Number(existingShowcaseRows?.total || 0) === 0) {
    const seedRows = buildPublicRoomSeedRows();

    for (const room of seedRows) {
      await executeQuery(
        `
          INSERT INTO Public_Room_Showcase (
            Showcase_Room_id,
            Category,
            Room_Name,
            Capacity_Label,
            Price_Min,
            Price_Max,
            Price_Unit,
            Description,
            Image_Url,
            Is_Available,
            Sort_Order
          )
          VALUES (
            @id,
            @category,
            @roomName,
            @capacityLabel,
            @priceMin,
            @priceMax,
            @priceUnit,
            @description,
            @imageUrl,
            @isAvailable,
            @sortOrder
          )
        `,
        (request) =>
          request
            .input("id", sql.Int, room.id)
            .input("category", sql.NVarChar(20), room.category)
            .input("roomName", sql.NVarChar(120), room.title)
            .input("capacityLabel", sql.NVarChar(40), room.capacity)
            .input("priceMin", sql.Int, room.priceMin)
            .input("priceMax", sql.Int, room.priceMax)
            .input("priceUnit", sql.NVarChar(50), room.priceUnit)
            .input("description", sql.NVarChar(400), room.description)
            .input("imageUrl", sql.NVarChar(600), room.image)
            .input("isAvailable", sql.Bit, room.isAvailable ? 1 : 0)
            .input("sortOrder", sql.Int, room.sortOrder)
      );
    }
  }

  for (const patch of PUBLIC_ROOM_IMAGE_PATCHES) {
    await executeQuery(
      `
        UPDATE Public_Room_Showcase
        SET Image_Url = @imageUrl
        WHERE Room_Name = @roomName
      `,
      (request) =>
        request
          .input("roomName", sql.NVarChar(120), patch.title)
          .input("imageUrl", sql.NVarChar(600), patch.image)
    );
  }

  publicRoomShowcaseEnsured = true;
};

module.exports = {
  ensurePublicRoomShowcaseTable,
};
