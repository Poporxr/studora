import {
  assertResendRecipientAllowed,
  escapeHtml,
  getAbsoluteUrl,
  renderStudoraEmail,
  sendResendEmail,
} from "./email-template";

type AdminMessageEmailInput = {
  actionUrl?: string | null;
  body: string;
  recipientEmail: string;
  recipientName?: string | null;
  title: string;
  type: string;
};

function formatType(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export async function sendAdminMessageEmail({
  actionUrl,
  body,
  recipientEmail,
  recipientName,
  title,
  type,
}: AdminMessageEmailInput) {
  assertResendRecipientAllowed(recipientEmail, "admin message");

  const safeBody = escapeHtml(body).replaceAll("\n", "<br />");
  const absoluteActionUrl = getAbsoluteUrl(actionUrl);
  const html = renderStudoraEmail({
    body: `
      <p style="margin:0;">Hello ${escapeHtml(recipientName || "there")},</p>
      <p style="margin:22px 0 0;">${safeBody}</p>
    `,
    cta: absoluteActionUrl
      ? {
          href: absoluteActionUrl,
          label: "Open Studora",
        }
      : undefined,
    eyebrow: formatType(type),
    headline: title,
    intro: "A Studora admin sent you an update.",
  });

  await sendResendEmail({
    html,
    subject: title,
    to: recipientEmail,
  });
}
