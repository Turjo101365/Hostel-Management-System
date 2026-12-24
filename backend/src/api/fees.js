const sql = require("mssql");
const { ensureFeesTable } = require("../database/feesTable");
const { executeQuery, insertWithNextId, queryOne, queryRows } = require("../database/query");
const { registerRecordRoutes } = require("../utils/records");
const { normalizeString, parsePositiveInt } = require("../utils/values");

const feeSelectQuery = "SELECT Fee_id AS id, Fee_id AS fee_id, Type AS type, Amount AS amount FROM Fee_Structure";

const withId = (id) => (request) => request.input("id", sql.Int, id);
const withFee = (fee) => (request) =>
  request.input("type", sql.NVarChar(50), fee.type).input("amount", sql.Int, fee.amount);

const readFee = (body) => {
  const type = normalizeString(body.type);
  const amount = parsePositiveInt(body.amount);

  if (!type || type.length > 50) return { message: "The fee type needs 1 to 50 characters." };
  if (!amount) return { message: "Amount must be a positive number." };
  return { values: { type, amount } };
};

const registerFeeRoutes = (router) =>
  registerRecordRoutes(router, "/fees", {
    label: "fee type",
    ensure: ensureFeesTable,
    read: readFee,
    list: () => queryRows(`${feeSelectQuery} ORDER BY Fee_id`),
    find: (id) => queryOne(`${feeSelectQuery} WHERE Fee_id = @id`, withId(id)),
    insert: (fee) =>
      insertWithNextId("Fee_Structure", "Fee_id", { Type: "@type", Amount: "@amount" }, withFee(fee)),
    update: (id, fee) =>
      executeQuery("UPDATE Fee_Structure SET Type = @type, Amount = @amount WHERE Fee_id = @id", (request) =>
        withFee(fee)(withId(id)(request))
      ),
    remove: (id) => executeQuery("DELETE FROM Fee_Structure WHERE Fee_id = @id", withId(id)),
  });

module.exports = registerFeeRoutes;
