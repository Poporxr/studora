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
    <table class="studora-table" role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0 0;border:1px solid #3f3f46;border-collapse:separate;border-spacing:0;border-radius:6px;overflow:hidden;">
      <tbody>
        ${rows
          .map(
            (row, index) => `
              <tr>
                <td class="studora-table-label" style="width:44%;border-bottom:${index === rows.length - 1 ? "0" : "1px solid #3f3f46"};padding:10px 12px;font-size:13px;line-height:1.35;color:#ffffff;">${escapeHtml(row.label)}</td>
                <td class="studora-table-value" style="width:56%;border-bottom:${index === rows.length - 1 ? "0" : "1px solid #3f3f46"};padding:10px 12px;font-size:13px;line-height:1.35;color:#d4d4d8;">${escapeHtml(row.value)}</td>
              </tr>
            `,
          )
          .join("")}
      </tbody>
    </table>
  `;
}

function renderStudoraLogoMark() {
  return `
    <svg class="studora-logo-mark" width="24" height="24" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Studora logo mark" style="display:inline-block;width:24px;height:24px;vertical-align:middle;">
      <defs>
        <linearGradient id="studora-email-logo-gradient" x1="8" y1="4" x2="38" y2="42">
          <stop offset="0%" stop-color="#6D5EF8" />
          <stop offset="55%" stop-color="#5B5CF6" />
          <stop offset="100%" stop-color="#3B82F6" />
        </linearGradient>
        <linearGradient id="studora-email-logo-highlight" x1="12" y1="6" x2="34" y2="34">
          <stop offset="0%" stop-color="#A5B4FC" stop-opacity="0.95" />
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.18" />
        </linearGradient>
      </defs>
      <g transform="translate(1 1)">
        <path d="M31.6 4.3L28.8 8.9C26.8 7.2 24.4 6.3 21.3 6.3C18.7 6.3 16.4 7.4 16.4 9.4C16.4 11.2 17.8 12 21.4 12.9L25.2 13.8C31.2 15.2 34.4 17.6 34.4 22.3C34.4 28.1 29.2 31.2 22 31.2C16.7 31.2 12.4 29.7 9.2 26.7L12.9 22.7C15.2 24.8 18.2 25.9 21.9 25.9C25.4 25.9 28 24.5 28 22C28 19.9 26.6 19 22.8 18.1L19 17.2C13.7 16 10.2 13.8 10.2 9.3C10.2 4.1 15.2 1.2 21.8 1.2C25.9 1.2 29.3 2.2 31.6 4.3Z" fill="url(#studora-email-logo-gradient)" />
        <path d="M28.2 8.4C26.5 7.1 24.1 6.3 21.3 6.3C18.7 6.3 16.4 7.4 16.4 9.4C16.4 11.2 17.8 12 21.4 12.9L25.2 13.8" stroke="url(#studora-email-logo-highlight)" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" opacity="0.9" />
      </g>
    </svg>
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
    <style>
      :root {
        color-scheme: light dark;
        supported-color-schemes: light dark;
      }

      @media (prefers-color-scheme: light) {
        .studora-email-bg { background:#f4f4f5 !important; color:#000000 !important; }
        .studora-email-shell { background:#ffffff !important; border-color:#d4d4d8 !important; }
        .studora-email-divider { border-color:#d4d4d8 !important; }
        .studora-email-logo-text,
        .studora-email-heading,
        .studora-table-label,
        .studora-email-link { color:#000000 !important; }
        .studora-email-eyebrow,
        .studora-email-intro,
        .studora-email-body,
        .studora-email-note,
        .studora-email-footer,
        .studora-table-value { color:#27272a !important; }
        .studora-table { border-color:#d4d4d8 !important; }
        .studora-table-label,
        .studora-table-value { border-color:#d4d4d8 !important; }
        .studora-email-cta { background:#000000 !important; color:#ffffff !important; }
      }

      @media screen and (min-width: 640px) {
        .studora-email-bg { padding:40px 16px !important; }
        .studora-email-shell { max-width:560px !important; }
        .studora-email-header { padding:34px 36px 20px !important; }
        .studora-email-logo-text { font-size:28px !important; }
        .studora-logo-mark { width:26px !important; height:26px !important; }
        .studora-email-divider { margin-left:36px !important; margin-right:36px !important; }
        .studora-email-content { padding:34px 36px 24px !important; }
        .studora-email-heading { font-size:34px !important; }
        .studora-email-intro { font-size:17px !important; }
        .studora-email-body { font-size:16px !important; }
        .studora-table-label,
        .studora-table-value { padding:12px 14px !important; font-size:14px !important; }
        .studora-email-footer { padding:28px 36px 30px !important; }
      }
    </style>
    <div class="studora-email-bg" style="margin:0;background:#050505;padding:22px 10px;font-family:Arial,'Helvetica Neue',Helvetica,sans-serif;color:#ffffff;">
      <div class="studora-email-shell" style="margin:0 auto;max-width:420px;border:1px solid #3f3f46;border-radius:4px;background:#000000;">
        <div class="studora-email-header" style="padding:28px 24px 16px;text-align:center;">
          <div class="studora-email-logo-text" style="white-space:nowrap;font-size:24px;line-height:1;font-weight:800;letter-spacing:0.1em;color:#ffffff;">
            <span style="display:inline-block;margin-right:8px;letter-spacing:0;vertical-align:middle;">${renderStudoraLogoMark()}</span>STUDORA
          </div>
        </div>

        <div class="studora-email-divider" style="margin:0 24px;border-top:1px solid #3f3f46;"></div>

        <div class="studora-email-content" style="padding:28px 24px 22px;">
          ${
            eyebrow
              ? `<p class="studora-email-eyebrow" style="margin:0 0 14px;font-size:12px;line-height:1.35;letter-spacing:0.14em;text-transform:uppercase;color:#d4d4d8;">${escapeHtml(eyebrow)}</p>`
              : ""
          }
          <h1 class="studora-email-heading" style="margin:0;font-size:28px;line-height:1.14;font-weight:800;letter-spacing:0;color:#ffffff;">
            ${escapeHtml(headline)}
          </h1>
          ${
            intro
              ? `<p class="studora-email-intro" style="margin:14px 0 0;font-size:15px;line-height:1.45;color:#d4d4d8;">${escapeHtml(intro)}</p>`
              : ""
          }

          <div class="studora-email-body" style="margin-top:28px;font-size:15px;line-height:1.6;color:#f4f4f5;">
            ${body}
          </div>

          ${
            cta
              ? `<div style="margin:24px 0 0;text-align:center;">
                  <a class="studora-email-cta" href="${escapeHtml(cta.href)}" style="display:block;border-radius:6px;background:#ffffff;padding:14px 18px;font-size:15px;font-weight:700;color:#000000;text-decoration:none;">${escapeHtml(cta.label)}</a>
                </div>`
              : ""
          }

          ${
            footerNote
              ? `<p class="studora-email-note" style="margin:22px 0 0;font-size:14px;line-height:1.5;color:#d4d4d8;">${escapeHtml(footerNote)}</p>`
              : ""
          }
        </div>

        <div class="studora-email-divider" style="margin:0 24px;border-top:1px solid #3f3f46;"></div>

        <div class="studora-email-footer" style="padding:24px 24px 26px;text-align:center;color:#d4d4d8;">
          <p style="margin:0;font-size:12px;line-height:1.5;">Studora &middot; Academic tools and resources for Nigerian students</p>
          <p style="margin:18px 0 0;font-size:12px;line-height:1.5;">
            <a class="studora-email-link" href="${escapeHtml(getAppUrl("/contact"))}" style="color:#ffffff;text-decoration:none;">Help Centre</a>
            <span style="display:inline-block;width:24px;"></span>
            <a class="studora-email-link" href="${escapeHtml(getAppUrl("/privacy"))}" style="color:#ffffff;text-decoration:none;">Privacy</a>
            <span style="display:inline-block;width:24px;"></span>
            <a class="studora-email-link" href="${escapeHtml(getAppUrl("/terms"))}" style="color:#ffffff;text-decoration:none;">Terms</a>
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
