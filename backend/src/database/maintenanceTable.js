const { executeQuery } = require("./query");
const { ensureStudentsTable } = require("./studentsTable");

let ensured = false;

const ensureMaintenanceTable = async () => {
  if (ensured) {
    return;
  }

  await ensureStudentsTable();
  await executeQuery(`
    IF OBJECT_ID('dbo.Maintenance', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.Maintenance (
          Request_id INT NOT NULL,
          Room_id INT NOT NULL,
          Issue_type NVARCHAR(100) NOT NULL,
          Date_Reported DATE NOT NULL,
          Status NVARCHAR(20) NOT NULL,
          CONSTRAINT PK_Maintenance PRIMARY KEY (Request_id),
          CONSTRAINT CK_Maintenance_Status CHECK (Status IN ('Pending', 'In Progress', 'Completed')),
          CONSTRAINT FK_Maintenance_Room FOREIGN KEY (Room_id) REFERENCES dbo.Room(Room_id)
      );
    END;
  `);

  ensured = true;
};

module.exports = {
  ensureMaintenanceTable,
};
