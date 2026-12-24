const { authorizeRoles } = require("../middleware/auth");
const { asyncHandler } = require("../utils/asyncHandler");
const { inviteAdmin } = require("../handlers/adminAuth");
const { ensureUserColumns } = require("../database/usersTable");
const { queryRows, queryOne, executeQuery } = require("../database/query");
const { getDisplayName, getAdminRole } = require("../utils/people");
const { parsePositiveInt } = require("../utils/values");
const sql = require("mssql");

const registerAdminRoutes = (router) => {
  router.post(
    "/admin/invite",
    authorizeRoles("SuperAdmin"),
    asyncHandler(inviteAdmin)
  );

  router.get(
    "/admins",
    authorizeRoles("SuperAdmin"),
    asyncHandler(async (req, res) => {
      await ensureUserColumns();

      const rows = await queryRows(
        `
          SELECT
            id,
            email,
            ISNULL(fullName, '') AS fullName,
            ISNULL(phoneNumber, '') AS phoneNumber,
            Role AS role,
            createdAt,
            lastLogin
          FROM Users
          WHERE Role = 'Admin'
          ORDER BY createdAt DESC, id DESC
        `
      );

      res.json(
        rows.map((row) => ({
          id: row.id,
          email: row.email,
          name: row.fullName || getDisplayName(row.email),
          phoneNumber: row.phoneNumber || null,
          role: row.role,
          createdAt: row.createdAt,
          lastLogin: row.lastLogin,
        }))
      );
    })
  );

  router.delete(
    "/admins/:id",
    authorizeRoles("SuperAdmin"),
    asyncHandler(async (req, res) => {
      await ensureUserColumns();

      const adminId = parsePositiveInt(req.params.id);

      if (!adminId) {
        res.status(400).json({ message: "A valid admin ID is required." });
        return;
      }

      const existingAdmin = await queryOne(
        `
          SELECT id, email, Role AS role
          FROM Users
          WHERE id = @id
        `,
        (request) => request.input("id", sql.Int, adminId)
      );

      if (!existingAdmin) {
        res.status(404).json({ message: "Admin account not found." });
        return;
      }

      if (getAdminRole(existingAdmin) !== "Admin") {
        res.status(403).json({ message: "Only standard admin accounts can be removed here." });
        return;
      }

      await executeQuery(
        "DELETE FROM Users WHERE id = @id",
        (request) => request.input("id", sql.Int, adminId)
      );

      res.json({ message: "Admin account removed successfully." });
    })
  );
};

module.exports = registerAdminRoutes;
