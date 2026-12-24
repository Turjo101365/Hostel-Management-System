const { executeQuery } = require("./query");
const { ensureStudentsTable } = require("./studentsTable");

let ensured = false;

const ensureFeesTable = async () => {
  if (ensured) {
    return;
  }

  await ensureStudentsTable();
  await executeQuery(`
    IF OBJECT_ID('dbo.Fee_Structure', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.Fee_Structure (
          Fee_id INT NOT NULL,
          Type NVARCHAR(50) NOT NULL,
          Amount INT NOT NULL,
          CONSTRAINT PK_Fee_Structure PRIMARY KEY (Fee_id),
          CONSTRAINT CK_Fee_Structure_Amount CHECK (Amount > 0)
      );
    END;
  `);

  ensured = true;
};

module.exports = {
  ensureFeesTable,
};
