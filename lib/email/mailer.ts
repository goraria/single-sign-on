import "server-only";
import { formatOtpEmail, type EmailOtpType } from "@/utils/formatter";
import nodemailer from "@gorth-com/principle/cores/nodemailer";

import {
  emailFrom,
  emailFromName,
  emailReplyTo,
  smtpHost,
  smtpPassword,
  smtpPort,
  smtpSecure,
  smtpService,
  smtpUser,
} from "@/utils/environment";

export type MailTransporter = ReturnType<typeof nodemailer.createTransport>;

let transporter: MailTransporter | null = null;

function isGmailTransport() {
  return (
    smtpService?.toLowerCase() === "gmail" ||
    smtpHost?.toLowerCase() === "smtp.gmail.com"
  );
}

function getSmtpPassword() {
  if (!smtpPassword) return undefined;

  if (!isGmailTransport()) return smtpPassword;

  const appPassword = smtpPassword.replace(/\s+/g, "");

  if (appPassword.length !== 16) {
    throw new Error(
      "Gmail SMTP requires a 16-character App Password in SMTP_PASS; a regular Google account password cannot be used",
    );
  }

  return appPassword;
}

function getTransporter() {
  if (transporter) return transporter;

  if (!smtpUser || !smtpPassword) {
    throw new Error("Missing SMTP_USER or SMTP_PASS");
  }

  if (!smtpService && !smtpHost) {
    throw new Error("Missing SMTP_SERVICE or SMTP_HOST");
  }

  if (!smtpService && (!Number.isInteger(smtpPort) || smtpPort <= 0)) {
    throw new Error("SMTP_PORT must be a valid positive integer");
  }

  const auth = {
    user: smtpUser,
    pass: getSmtpPassword(),
  };

  transporter = smtpService
    ? nodemailer.createTransport({ service: smtpService, auth })
    : nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth,
      });

  return transporter;
}

function normalizeDeliveryError(cause: unknown) {
  if (!cause || typeof cause !== "object") return cause;

  const responseCode =
    "responseCode" in cause && typeof cause.responseCode === "number"
      ? cause.responseCode
      : null;
  const response =
    "response" in cause && typeof cause.response === "string"
      ? cause.response
      : "";

  if (
    responseCode === 550 &&
    response.toLowerCase().includes("daily user sending limit exceeded")
  ) {
    return new Error(
      "Gmail daily sending limit exceeded. Gmail can block outgoing mail for up to 24 hours; wait for the rolling quota to reset or configure a transactional email provider.",
      { cause },
    );
  }

  return cause;
}

export async function sendVerificationOtpEmail({
  email,
  otp,
  type,
}: {
  email: string;
  otp: string;
  type: EmailOtpType;
}) {
  if (!/^\d{6}$/.test(otp)) {
    throw new Error("Email OTP must contain exactly six digits");
  }

  const fromAddress = emailFrom ?? smtpUser;

  if (!fromAddress) throw new Error("Missing EMAIL_FROM or SMTP_USER");

  let result;

  try {
    result = await getTransporter().sendMail({
      from: `${emailFromName} <${fromAddress}>`,
      replyTo: emailReplyTo,
      to: email,
      ...formatOtpEmail(type, otp),
    });
  } catch (cause) {
    throw normalizeDeliveryError(cause);
  }

  const accepted = Array.isArray(result.accepted) ? result.accepted : [];
  const rejected = Array.isArray(result.rejected) ? result.rejected : [];

  if (!accepted.length || rejected.length) {
    throw new Error("The SMTP server did not accept the OTP recipient");
  }

  console.info("[email] OTP accepted by SMTP server", {
    type,
    accepted: accepted.length,
    rejected: rejected.length,
    messageId: result.messageId,
  });

  return result;
}
