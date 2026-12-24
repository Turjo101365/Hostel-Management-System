const { getPool } = require("./pool");
const { ensureStudentsTable } = require("./studentsTable");

let roomChangeTableEnsured = false;

const ensureRoomChangeTable = async () => {
  if (roomChangeTableEnsured) {
    return;
  }

  await ensureStudentsTable();
  const pool = await getPool();

  await pool.request().query(`
    IF OBJECT_ID('dbo.Room_Change_Request', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.Room_Change_Request (
          Request_id INT IDENTITY(1,1) NOT NULL,
          Student_id INT NOT NULL,
          From_Room_Number NVARCHAR(20) NOT NULL,
          Wanted_Category NVARCHAR(20) NOT NULL,
          Reason NVARCHAR(300) NOT NULL,
          Status NVARCHAR(20) NOT NULL CONSTRAINT DF_Room_Change_Request_Status DEFAULT 'Pending',
          Given_Room_Number NVARCHAR(20) NULL,
          Admin_Note NVARCHAR(250) NULL,
          Decided_By INT NULL,
          Decided_At DATETIME NULL,
          Created_At DATETIME NOT NULL CONSTRAINT DF_Room_Change_Request_Created_At DEFAULT GETDATE(),
          CONSTRAINT PK_Room_Change_Request PRIMARY KEY (Request_id),
          CONSTRAINT CK_Room_Change_Request_Status CHECK (Status IN ('Pending', 'Approved', 'Rejected', 'Cancelled')),
          CONSTRAINT CK_Room_Change_Request_Category CHECK (Wanted_Category IN ('single', 'double', 'triple', 'shared')),
          CONSTRAINT FK_Room_Change_Request_Student FOREIGN KEY (Student_id) REFERENCES dbo.Students(Student_id) ON DELETE CASCADE
      );

      -- One open request per student.
      CREATE UNIQUE INDEX UQ_Room_Change_Request_Open
      ON dbo.Room_Change_Request (Student_id) WHERE Status = 'Pending';
    END;
  `);

  roomChangeTableEnsured = true;
};

module.exports = {
  ensureRoomChangeTable,
};
