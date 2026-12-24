const { getPool } = require("./pool");

const requestWithInputs = (pool, applyInputs) => {
  const request = pool.request();
  return applyInputs ? applyInputs(request) : request;
};

const executeQuery = async (query, applyInputs) => {
  const pool = await getPool();
  return requestWithInputs(pool, applyInputs).query(query);
};

const queryRows = async (query, applyInputs) => {
  const result = await executeQuery(query, applyInputs);
  return result.recordset;
};

const queryOne = async (query, applyInputs) => {
  const rows = await queryRows(query, applyInputs);
  return rows[0] || null;
};

const getNextId = async (tableName, columnName) => {
  const row = await queryOne(
    `SELECT ISNULL(MAX(${columnName}), 0) + 1 AS next_id FROM ${tableName}`
  );

  return Number(row?.next_id || 1);
};

// Adds a row under the next free number. The lock keeps two inserts that arrive
// together from getting the same one.
const insertWithNextId = async (tableName, idColumn, columns, applyInputs) => {
  const names = Object.keys(columns);
  const row = await queryOne(
    `
      INSERT INTO ${tableName} (${[idColumn, ...names].join(", ")})
      OUTPUT INSERTED.${idColumn} AS id
      SELECT ISNULL(MAX(${idColumn}), 0) + 1, ${names.map((name) => columns[name]).join(", ")}
      FROM ${tableName} WITH (TABLOCKX, HOLDLOCK)
    `,
    applyInputs
  );

  return row.id;
};

// Databases made from an older HostelDB.sql number the payments themselves and
// refuse an insert that brings its own Payment_id unless it is allowed first.
const withExplicitPaymentId = (insertStatement) => `
  DECLARE @paymentIdIsIdentity INT = COLUMNPROPERTY(OBJECT_ID('dbo.Payment'), 'Payment_id', 'IsIdentity');
  IF @paymentIdIsIdentity = 1 SET IDENTITY_INSERT dbo.Payment ON;
  ${insertStatement};
  IF @paymentIdIsIdentity = 1 SET IDENTITY_INSERT dbo.Payment OFF;
`;

module.exports = {
  requestWithInputs,
  executeQuery,
  queryRows,
  queryOne,
  getNextId,
  insertWithNextId,
  withExplicitPaymentId,
};
