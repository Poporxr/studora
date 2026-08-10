import {
  assertResendRecipientAllowed,
  escapeHtml,
  getAppUrl,
  renderEmailTable,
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
      eyebrow: "Account",
      headline: "Your Studora account has been suspended",
      intro:
        "Your account access was paused after a moderation review.",
      subject: "Your Studora account has been suspended",
    };
  }

  if (kind === "deactivated") {
    return {
      eyebrow: "Account",
      headline: "Your Studora account has been deactivated",
      intro:
        "Your account access was closed after a moderation review.",
      subject: "Your Studora account has been deactivated",
    };
  }

  return {
    eyebrow: "Verification",
    headline: "Your verified badge has been removed",
    intro:
      "Your Studora verification was removed after a moderation review.",
    subject: "Your Studora verification has been revoked",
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
      <p style="margin:22px 0 0;">An admin reviewed your account activity against Studora community and verification rules.</p>
      ${renderEmailTable([{ label: "Reason", value: reason }])}
    `,
    cta: {
      href: getAppUrl("/community-guidelines"),
      label: "Review guidelines",
    },
    eyebrow: copy.eyebrow,
    footerNote: "If you believe this was a mistake, contact Studora support.",
    headline: copy.headline,
    intro: copy.intro,
  });

  await sendResendEmail({
    html,
    subject: copy.subject,
    to: recipientEmail,
  });
}
