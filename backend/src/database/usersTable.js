const { getPool } = require("./pool");
const sql = require("mssql");
const { normalizeString } = require("../utils/values");
const { executeQuery, queryOne } = require("./query");
const { FIXED_SUPER_ADMIN_EMAIL, FIXED_SUPER_ADMIN_NAME, FIXED_SUPER_ADMIN_PASSWORD_HASH, LEGACY_FIXED_SUPER_ADMIN_PASSWORD_HASH } = require("../config/superAdmin");

let userColumnsEnsured = false;

let adminInvitationsEnsured = false;

const ensureUserColumns = async () => {
  if (userColumnsEnsured) {
    return;
  }

  const pool = await getPool();

  await pool.request().query(`
    IF COL_LENGTH('Users', 'fullName') IS NULL
    BEGIN
      ALTER TABLE Users ADD fullName NVARCHAR(120) NULL;
    END;

    IF COL_LENGTH('Users', 'phoneNumber') IS NULL
    BEGIN
      ALTER TABLE Users ADD phoneNumber NVARCHAR(30) NULL;
    END;

    IF COL_LENGTH('Users', 'passwordResetCodeHash') IS NULL
    BEGIN
      ALTER TABLE Users ADD passwordResetCodeHash NVARCHAR(255) NULL;
    END;

    IF COL_LENGTH('Users', 'passwordResetExpiresAt') IS NULL
    BEGIN
      ALTER TABLE Users ADD passwordResetExpiresAt DATETIME NULL;
    END;

    IF COL_LENGTH('Users', 'Role') IS NULL
    BEGIN
      ALTER TABLE Users ADD Role NVARCHAR(20) NOT NULL CONSTRAINT DF_Users_Role DEFAULT 'Admin';
    END;
  `);

  await pool.request().query(`
    IF COL_LENGTH('Users', 'Role') IS NOT NULL
    BEGIN
      UPDATE Users
      SET Role = 'Admin'
      WHERE Role IS NULL;
    END;

    IF NOT EXISTS (
      SELECT 1
      FROM sys.check_constraints
      WHERE name = 'CK_Users_Role'
        AND parent_object_id = OBJECT_ID('dbo.Users')
    )
    BEGIN
      ALTER TABLE Users
      ADD CONSTRAINT CK_Users_Role CHECK (Role IN ('Admin', 'SuperAdmin'));
    END;
  `);

  userColumnsEnsured = true;
};

const ensureAdminInvitationsTable = async () => {
  if (adminInvitationsEnsured) {
    return;
  }

  const pool = await getPool();

  await pool.request().query(`
    IF OBJECT_ID('dbo.AdminInvitations', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.AdminInvitations (
        Id INT IDENTITY(1,1) NOT NULL,
        Email NVARCHAR(100) NOT NULL,
        Token NVARCHAR(128) NOT NULL,
        CreatedAt DATETIME NOT NULL CONSTRAINT DF_AdminInvitations_CreatedAt DEFAULT GETDATE(),
        IsUsed BIT NOT NULL CONSTRAINT DF_AdminInvitations_IsUsed DEFAULT 0,
        CONSTRAINT PK_AdminInvitations PRIMARY KEY (Id),
        CONSTRAINT UQ_AdminInvitations_Token UNIQUE (Token)
      );
    END;

    IF NOT EXISTS (
      SELECT 1
      FROM sys.indexes
      WHERE object_id = OBJECT_ID('dbo.AdminInvitations')
        AND name = 'IX_AdminInvitations_Email_IsUsed'
    )
    BEGIN
      CREATE INDEX IX_AdminInvitations_Email_IsUsed
      ON dbo.AdminInvitations (Email, IsUsed);
    END;
  `);

  adminInvitationsEnsured = true;
};

const ensureFixedSuperAdminAccount = async () => {
  await ensureUserColumns();

  const existingSuperAdmin = await queryOne(
    `
      SELECT
        id,
        passwordHash
      FROM Users
      WHERE email = @email
    `,
    (request) => request.input("email", sql.NVarChar(100), FIXED_SUPER_ADMIN_EMAIL)
  );

  if (!existingSuperAdmin) {
    await executeQuery(
      `
        INSERT INTO Users (email, fullName, Role, passwordHash)
        VALUES (@email, @fullName, 'SuperAdmin', @passwordHash)
      `,
      (request) =>
        request
          .input("email", sql.NVarChar(100), FIXED_SUPER_ADMIN_EMAIL)
          .input("fullName", sql.NVarChar(120), FIXED_SUPER_ADMIN_NAME)
          .input("passwordHash", sql.NVarChar(255), FIXED_SUPER_ADMIN_PASSWORD_HASH)
    );
    return;
  }

  const usesLegacyPasswordHash =
    normalizeString(existingSuperAdmin.passwordHash) === LEGACY_FIXED_SUPER_ADMIN_PASSWORD_HASH;

  await executeQuery(
    `
      UPDATE Users
      SET fullName = @fullName,
          Role = 'SuperAdmin'
          ${usesLegacyPasswordHash ? ", passwordHash = @passwordHash" : ""}
      WHERE email = @email
    `,
    (request) => {
      request
        .input("email", sql.NVarChar(100), FIXED_SUPER_ADMIN_EMAIL)
        .input("fullName", sql.NVarChar(120), FIXED_SUPER_ADMIN_NAME);

      if (usesLegacyPasswordHash) {
        request.input("passwordHash", sql.NVarChar(255), FIXED_SUPER_ADMIN_PASSWORD_HASH);
      }

      return request;
    }
  );
};

module.exports = {
  ensureUserColumns,
  ensureAdminInvitationsTable,
  ensureFixedSuperAdminAccount,
};
