const { normalizeString } = require("../utils/values");
const nodemailer = require("nodemailer");

const getClientOrigin = () =>
  normalizeString(process.env.CLIENT_ORIGIN) || "http://localhost:5173";

const getNormalizedSmtpService = () =>
  normalizeString(process.env.SMTP_SERVICE);

const getNormalizedSmtpHost = () =>
  normalizeString(process.env.SMTP_HOST);

const getNormalizedSmtpUser = () =>
  normalizeString(process.env.SMTP_USER);

const getNormalizedSmtpPassword = () => {
  const password = String(process.env.SMTP_PASS || "").trim();

  if (!password) {
    return "";
  }

  const service = getNormalizedSmtpService().toLowerCase();
  const host = getNormalizedSmtpHost().toLowerCase();
  const isGoogleMailProvider =
    service === "gmail" ||
    host.includes("gmail.com") ||
    host.includes("googlemail.com");

  return isGoogleMailProvider ? password.replace(/\s+/g, "") : password;
};

const createMailTransport = () => {
  const service = getNormalizedSmtpService();
  const host = getNormalizedSmtpHost();
  const user = getNormalizedSmtpUser();
  const pass = getNormalizedSmtpPassword();

  if (service && user && pass) {
    return nodemailer.createTransport({
      service,
      auth: {
        user,
        pass,
      },
    });
  }

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user,
      pass,
    },
  });
};

const sendResetEmail = async ({ email, code, expiresAt }) => {
  const transport = createMailTransport();

  if (!transport) {
    return {
      delivered: false,
      previewOnly: true,
    };
  }

  try {
    await transport.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to: email,
      subject: "HostelMS password reset code",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px;">
          <h2 style="margin-bottom: 12px; color: #1E3A5F;">Reset your HostelMS password</h2>
          <p style="color: #334155; line-height: 1.6;">
            Use the verification code below in the Reset Password screen.
          </p>
          <div style="margin: 24px 0; padding: 16px; border-radius: 12px; background: #EFF6FF; text-align: center;">
            <span style="font-size: 30px; letter-spacing: 6px; font-weight: 700; color: #1D4ED8;">${code}</span>
          </div>
          <p style="color: #475569; line-height: 1.6;">
            This code expires at ${expiresAt.toLocaleString()}.
          </p>
          <p style="color: #64748B; font-size: 14px; line-height: 1.6;">
            If you did not request a password reset, you can safely ignore this email.
          </p>
        </div>
      `,
    });
  } catch (error) {
    const failureReason = error?.message || "SMTP delivery failed";
    console.error(`Password reset email delivery failed for ${email}: ${failureReason}`);

    return {
      delivered: false,
      previewOnly: true,
      failureReason,
    };
  }

  return {
    delivered: true,
    previewOnly: false,
  };
};

const sendAdminInviteEmail = async ({ email, token }) => {
  const transport = createMailTransport();
  const registrationUrl = `${getClientOrigin()}/admin/register?token=${token}`;

  if (!transport) {
    return {
      delivered: false,
      previewOnly: true,
      registrationUrl,
    };
  }

  try {
    await transport.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to: email,
      subject: "You're invited to join HostelMS as an admin",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px;">
          <h2 style="margin-bottom: 12px; color: #1E3A5F;">Admin invitation</h2>
          <p style="color: #334155; line-height: 1.6;">
            A Super Admin invited you to create a HostelMS admin account.
          </p>
          <p style="margin: 24px 0;">
            <a
              href="${registrationUrl}"
              style="display: inline-block; padding: 12px 20px; border-radius: 10px; background: #1D4ED8; color: #FFFFFF; text-decoration: none; font-weight: 700;"
            >
              Complete Admin Registration
            </a>
          </p>
          <p style="color: #475569; line-height: 1.6; word-break: break-all;">
            If the button does not work, use this link:<br />${registrationUrl}
          </p>
        </div>
      `,
    });
  } catch (error) {
    const failureReason = error?.message || "SMTP delivery failed";
    console.error(`Admin invite email delivery failed for ${email}: ${failureReason}`);

    return {
      delivered: false,
      previewOnly: true,
      registrationUrl,
      failureReason,
    };
  }

  return {
    delivered: true,
    previewOnly: false,
    registrationUrl,
  };
};

module.exports = {
  getClientOrigin,
  getNormalizedSmtpService,
  getNormalizedSmtpHost,
  getNormalizedSmtpUser,
  getNormalizedSmtpPassword,
  createMailTransport,
  sendResetEmail,
  sendAdminInviteEmail,
};
