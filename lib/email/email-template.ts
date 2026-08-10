export const resendAdminEmail = process.env.ADMIN_EMAIL;
export const resendApiKey = process.env.RESEND_API_KEY;
export const resendFromEmail = process.env.RESEND_FROM_EMAIL;
export const replyToEmail = process.env.REPLY_TO;

function usesResendDevSender() {
  return resendFromEmail?.includes("resend.dev") ?? false;
}

export function assertResendRecipientAllowed(recipientEmail: string, emailType: string) {
  if (!usesResendDevSender()) {
    return;
  }

  if (!resendAdminEmail) {
    throw new Error(
      `RESEND_FROM_EMAIL is using the resend.dev test domain. Verify a sending domain in Resend before sending ${emailType} emails to user addresses.`,
    );
  }

  if (recipientEmail.toLowerCase() !== resendAdminEmail.toLowerCase()) {
    throw new Error(
      "RESEND_FROM_EMAIL is using the resend.dev test domain. Resend will only deliver test emails to your own verified address until you verify a sending domain.",
    );
  }
}

export function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function getAppUrl(path = "/student/home") {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.APP_BASE_URL ??
    process.env.APP_URL ??
    "https://studora.com.ng";

  return new URL(path, baseUrl).toString();
}

export function getAbsoluteUrl(actionUrl: string | null | undefined) {
  if (!actionUrl) return null;
  if (actionUrl.startsWith("https://")) return actionUrl;
  return getAppUrl(actionUrl);
}

export function formatEmailDate(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function renderEmailTable(rows: { label: string; value: string }[]) {
  if (rows.length === 0) return "";

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:28px 0 0;border:1px solid #3f3f46;border-collapse:separate;border-spacing:0;border-radius:6px;overflow:hidden;">
      <tbody>
        ${rows
          .map(
            (row, index) => `
              <tr>
                <td style="width:50%;border-bottom:${index === rows.length - 1 ? "0" : "1px solid #3f3f46"};padding:14px 18px;font-size:16px;line-height:1.4;color:#ffffff;">${escapeHtml(row.label)}</td>
                <td style="width:50%;border-bottom:${index === rows.length - 1 ? "0" : "1px solid #3f3f46"};padding:14px 18px;font-size:16px;line-height:1.4;color:#d4d4d8;">${escapeHtml(row.value)}</td>
              </tr>
            `,
          )
          .join("")}
      </tbody>
    </table>
  `;
}

export function renderStudoraEmail({
  body,
  cta,
  eyebrow,
  footerNote,
  headline,
  intro,
}: {
  body: string;
  cta?: { href: string; label: string };
  eyebrow?: string;
  footerNote?: string;
  headline: string;
  intro?: string;
}) {
  return `
    <div style="margin:0;background:#050505;padding:64px 16px;font-family:Arial,'Helvetica Neue',Helvetica,sans-serif;color:#ffffff;">
      <div style="margin:0 auto;max-width:640px;border:1px solid #3f3f46;border-radius:4px;background:#000000;">
        <div style="padding:56px 44px 28px;text-align:center;">
          <div style="font-size:38px;line-height:1;font-weight:800;letter-spacing:0.14em;color:#ffffff;">
            <span style="display:inline-block;margin-right:14px;letter-spacing:0;">&#128214;</span>STUDORA
          </div>
        </div>

        <div style="margin:0 44px;border-top:1px solid #3f3f46;"></div>

        <div style="padding:44px 44px 28px;">
          ${
            eyebrow
              ? `<p style="margin:0 0 18px;font-size:15px;line-height:1.4;letter-spacing:0.16em;text-transform:uppercase;color:#d4d4d8;">${escapeHtml(eyebrow)}</p>`
              : ""
          }
          <h1 style="margin:0;font-size:42px;line-height:1.16;font-weight:800;letter-spacing:0;color:#ffffff;">
            ${escapeHtml(headline)}
          </h1>
          ${
            intro
              ? `<p style="margin:18px 0 0;font-size:20px;line-height:1.45;color:#d4d4d8;">${escapeHtml(intro)}</p>`
              : ""
          }

          <div style="margin-top:38px;font-size:19px;line-height:1.65;color:#f4f4f5;">
            ${body}
          </div>

          ${
            cta
              ? `<div style="margin:32px 0 0;text-align:center;">
                  <a href="${escapeHtml(cta.href)}" style="display:block;border-radius:6px;background:#ffffff;padding:18px 24px;font-size:19px;font-weight:700;color:#000000;text-decoration:none;">${escapeHtml(cta.label)}</a>
                </div>`
              : ""
          }

          ${
            footerNote
              ? `<p style="margin:26px 0 0;font-size:16px;line-height:1.55;color:#d4d4d8;">${escapeHtml(footerNote)}</p>`
              : ""
          }
        </div>

        <div style="margin:0 44px;border-top:1px solid #3f3f46;"></div>

        <div style="padding:34px 44px 36px;text-align:center;color:#d4d4d8;">
          <p style="margin:0;font-size:15px;line-height:1.5;">Studora &middot; Academic tools and resources for Nigerian students</p>
          <p style="margin:28px 0 0;font-size:15px;line-height:1.5;">
            <a href="${escapeHtml(getAppUrl("/contact"))}" style="color:#ffffff;text-decoration:none;">Help Centre</a>
            <span style="display:inline-block;width:44px;"></span>
            <a href="${escapeHtml(getAppUrl("/privacy"))}" style="color:#ffffff;text-decoration:none;">Privacy</a>
            <span style="display:inline-block;width:44px;"></span>
            <a href="${escapeHtml(getAppUrl("/terms"))}" style="color:#ffffff;text-decoration:none;">Terms</a>
          </p>
        </div>
      </div>
    </div>
  `;
}

export async function sendResendEmail({
  html,
  subject,
  to,
}: {
  html: string;
  subject: string;
  to: string;
}) {
  if (!resendApiKey || !resendFromEmail) {
    throw new Error("Resend email env vars are missing.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: resendFromEmail,
      html,
      reply_to: replyToEmail ? [replyToEmail] : undefined,
      subject,
      to: [to],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Resend email failed with status ${response.status}: ${errorText}`);
  }
}
