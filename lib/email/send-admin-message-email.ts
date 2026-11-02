import {
  assertResendRecipientAllowed,
  escapeHtml,
  getAbsoluteUrl,
  renderStudoraEmail,
  sendResendEmail,
} from "./email-template";
import { renderAdminMessageMarkdown } from "./admin-message-markdown";

type AdminMessageEmailInput = {
  actionUrl?: string | null;
  body: string;
  idempotencyKey?: string;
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
  idempotencyKey,
  recipientEmail,
  recipientName,
  title,
  type,
}: AdminMessageEmailInput) {
  assertResendRecipientAllowed(recipientEmail, "admin message");

  const safeBody = renderAdminMessageMarkdown(body);
  const absoluteActionUrl = getAbsoluteUrl(actionUrl);
  const html = renderStudoraEmail({
    variant: "marketing",
    showHeadline: false,
    body: `
      <p style="margin:0;">Hello ${escapeHtml(recipientName || "there")},</p>
      <div style="margin:22px 0 0;">${safeBody}</div>
    `,
    cta: absoluteActionUrl
      ? {
          href: absoluteActionUrl,
          label: "View in Studora",
        }
      : undefined,
    eyebrow: formatType(type),
    headline: title,
  });

  await sendResendEmail({
    html,
    idempotencyKey,
    subject: title,
    to: recipientEmail,
  });
}
