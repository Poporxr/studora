import {
  assertResendRecipientAllowed,
  escapeHtml,
  getAppUrl,
  renderStudoraEmail,
  sendResendEmail,
} from "./email-template";

type AccountModerationKind = "deactivated" | "suspended" | "verification-revoked";

type AccountModerationEmailInput = {
  kind: AccountModerationKind;
  reason: string;
  recipientEmail: string;
  recipientName: string;
};

function getCopy(kind: AccountModerationKind) {
  if (kind === "suspended") {
    return {
      eyebrow: "Account notice",
      headline: "Your account has been suspended.",
      body: "We've suspended access to your Studora account following a review under our platform guidelines.",
      closing: "While your account is suspended, some or all Studora features may be unavailable.",
      footerNote: "If you believe this decision was made in error, contact Studora Support for assistance.",
      subject: "Your Studora account has been suspended",
    };
  }

  if (kind === "deactivated") {
    return {
      eyebrow: "Account notice",
      headline: "Your account has been deactivated.",
      body: "Your Studora account has been deactivated following a review under our platform guidelines.",
      closing: "Access to the account and its associated features is no longer available.",
      footerNote: "If you believe this decision was made in error or need more information, contact Studora Support.",
      subject: "Your Studora account has been deactivated",
    };
  }

  return {
    eyebrow: "Verification update",
    headline: "Your verification has been removed.",
    body: "Your Studora verification status has been removed following a review of your account.",
    closing: "This change removes the verified indicator from your profile but does not, by itself, prevent you from using your Studora account.",
    footerNote: "If you believe this decision was made in error, contact Studora Support.",
    subject: "Your Studora verification status has changed",
  };
}

export async function sendAccountModerationEmail({
  kind,
  reason,
  recipientEmail,
  recipientName,
}: AccountModerationEmailInput) {
  assertResendRecipientAllowed(recipientEmail, "moderation");

  const copy = getCopy(kind);
  const html = renderStudoraEmail({
    body: `
      <p style="margin:0;">Hello ${escapeHtml(recipientName)},</p>
      <p style="margin:22px 0 0;">${escapeHtml(copy.body)}</p>
      <p style="margin:22px 0 0;white-space:pre-line;"><strong>Reason</strong><br />${escapeHtml(reason)}</p>
      <p style="margin:22px 0 0;">${escapeHtml(copy.closing)}</p>
    `,
    cta: {
      href: getAppUrl("/community-guidelines"),
      label: kind === "verification-revoked" ? "Review verification guidelines" : "Review guidelines",
    },
    eyebrow: copy.eyebrow,
    footerNote: copy.footerNote,
    headline: copy.headline,
  });

  await sendResendEmail({
    html,
    subject: copy.subject,
    to: recipientEmail,
  });
}
