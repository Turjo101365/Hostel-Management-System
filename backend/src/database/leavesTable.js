const { executeQuery } = require("./query");
const { ensureStudentsTable } = require("./studentsTable");

let ensured = false;

const ensureLeavesTable = async () => {
  if (ensured) {
    return;
  }

  await ensureStudentsTable();
  await executeQuery(`
    IF OBJECT_ID('dbo.Leave_Request', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.Leave_Request (
          leave_id INT NOT NULL,
          student_id INT NOT NULL,
          from_date DATE NOT NULL,
          to_date DATE NOT NULL,
          reason NVARCHAR(255) NOT NULL,
          Status NVARCHAR(20) NOT NULL,
          CONSTRAINT PK_Leave_Request PRIMARY KEY (leave_id),
          CONSTRAINT CK_Leave_Request_Date_Range CHECK (to_date >= from_date),
          CONSTRAINT CK_Leave_Request_Status CHECK (Status IN ('Pending', 'Approved', 'Rejected')),
          CONSTRAINT FK_Leave_Request_Student FOREIGN KEY (student_id) REFERENCES dbo.Students(Student_id)
      );
    END;
  `);

  ensured = true;
};

module.exports = {
  ensureLeavesTable,
};
