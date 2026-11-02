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
    <table class="studora-table" role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0 0;table-layout:fixed;border:1px solid #e4e4e7;border-collapse:separate;border-spacing:0;border-radius:6px;overflow:hidden;">
      <tbody>
        ${rows
          .map(
            (row, index) => `
              <tr>
                <td class="studora-table-label" style="width:40%;vertical-align:top;word-wrap:break-word;border-bottom:${index === rows.length - 1 ? "0" : "1px solid #e4e4e7"};padding:12px;font-size:14px;line-height:1.5;color:#52525b;">${escapeHtml(row.label)}</td>
                <td class="studora-table-value" style="width:60%;vertical-align:top;word-wrap:break-word;border-bottom:${index === rows.length - 1 ? "0" : "1px solid #e4e4e7"};padding:12px;font-size:14px;line-height:1.5;color:#18181b;">${escapeHtml(row.value)}</td>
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
  variant = "transactional",
  showHeadline = true,
}: {
  body: string;
  cta?: { href: string; label: string };
  eyebrow?: string;
  footerNote?: string;
  headline: string;
  intro?: string;
  variant?: "transactional" | "marketing";
  showHeadline?: boolean;
}) {
  const marketing = variant === "marketing";
  const width = marketing ? 600 : 560;
  return `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light dark" />
<meta name="supported-color-schemes" content="light dark" />
<meta name="format-detection" content="telephone=no,address=no,email=no,date=no" />
<title>${escapeHtml(headline)}</title>
<style>
  :root { color-scheme:light dark; supported-color-schemes:light dark; }
  table { mso-table-lspace:0pt; mso-table-rspace:0pt; }
  .studora-email-heading, .studora-email-body, .studora-table td { overflow-wrap:anywhere; word-wrap:break-word; }
  .studora-email-body p { margin:0 0 20px; }
  .studora-email-body h1, .studora-email-body h2, .studora-email-body h3 { color:#18181b; line-height:1.3; margin:28px 0 12px; }
  .studora-email-body h1 { font-size:26px; }
  .studora-email-body h2 { font-size:22px; }
  .studora-email-body h3 { font-size:18px; }
  .studora-email-body a { color:#5b5cf6; text-decoration:underline; }
  .studora-email-body ul, .studora-email-body ol { padding-left:24px; margin:16px 0 24px; }
  .studora-email-body li { margin-bottom:8px; }
  .studora-email-body img { display:block; max-width:100%; height:auto; border-radius:10px; }
  .studora-email-body pre { white-space:pre-wrap; overflow-wrap:anywhere; padding:16px; background:#f4f4f5; color:#18181b; border-radius:8px; }
  .studora-email-body blockquote { margin:24px 0; padding:0 0 0 18px; border-left:3px solid #5b5cf6; }
  .studora-email-body table { width:100%; table-layout:fixed; border-collapse:collapse; }
  .studora-email-body th, .studora-email-body td { overflow-wrap:anywhere; border-bottom:1px solid #e4e4e7; padding:12px; text-align:left; }
  @media screen and (max-width:620px) {
    .studora-email-outer { padding:24px 12px !important; }
    .studora-email-header { padding:0 8px 24px !important; }
    .studora-email-content, .studora-email-hero { padding:28px 24px !important; }
    .studora-email-heading-marketing { font-size:30px !important; line-height:1.15 !important; }
    .studora-email-footer { padding:24px 12px !important; }
  }
  @media (prefers-color-scheme: dark) {
    body, .studora-email-bg { background:#111113 !important; }
    .studora-email-shell { background:#18181b !important; border-color:#303036 !important; }
    .studora-email-hero-marketing { background:#22223b !important; border-color:#3c3c59 !important; }
    .studora-email-heading, .studora-email-body h1, .studora-email-body h2, .studora-email-body h3, .studora-table-value { color:#f4f4f5 !important; }
    .studora-email-body, .studora-email-intro, .studora-table-label { color:#d4d4d8 !important; }
    .studora-email-footer, .studora-email-note, .studora-email-link { color:#a1a1aa !important; }
    .studora-email-logo-text, .studora-email-eyebrow, .studora-email-body a { color:#a5b4fc !important; }
    .studora-email-cta { background:#5b5cf6 !important; color:#ffffff !important; border-color:#5b5cf6 !important; }
    .studora-table, .studora-table td, .studora-email-body th, .studora-email-body td { border-color:#3f3f46 !important; }
  }
  [data-ogsc] .studora-email-bg { background:#111113 !important; }
  [data-ogsc] .studora-email-shell { background:#18181b !important; border-color:#303036 !important; }
  [data-ogsc] .studora-email-hero-marketing { background:#22223b !important; }
  [data-ogsc] .studora-email-heading, [data-ogsc] .studora-table-value { color:#f4f4f5 !important; }
  [data-ogsc] .studora-email-body, [data-ogsc] .studora-email-intro, [data-ogsc] .studora-table-label { color:#d4d4d8 !important; }
  [data-ogsc] .studora-email-footer, [data-ogsc] .studora-email-link, [data-ogsc] .studora-email-note { color:#a1a1aa !important; }
  [data-ogsc] .studora-email-logo-text, [data-ogsc] .studora-email-eyebrow { color:#a5b4fc !important; }
  [data-ogsc] .studora-email-cta { background:#5b5cf6 !important; color:#ffffff !important; }
</style>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${escapeHtml(intro || (showHeadline ? headline : "An update from Studora."))}</div>
<table role="presentation" class="studora-email-bg" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;background:#f4f4f5;">
<tr><td class="studora-email-outer" align="center" style="padding:40px 16px;font-family:Arial,'Helvetica Neue',Helvetica,sans-serif;">
<!--[if mso]><table role="presentation" width="${width}" align="center"><tr><td><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:${width}px;margin:0 auto;">
  <tr><td class="studora-email-header" style="padding:0 4px 28px;">
    <a class="studora-email-logo-text" href="${escapeHtml(getAppUrl("/"))}" style="font-size:20px;font-weight:800;letter-spacing:-0.6px;line-height:1.2;color:#5b5cf6;text-decoration:none;">STUDORA</a>
  </td></tr>
  <tr><td>
    <table role="presentation" class="studora-email-shell" data-email-variant="${variant}" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;table-layout:fixed;border:1px solid #e4e4e7;border-radius:16px;background:#ffffff;overflow:hidden;">
      ${showHeadline ? `<tr><td class="studora-email-hero${marketing ? " studora-email-hero-marketing" : ""}" style="padding:${marketing ? "40px" : "32px 36px 0"};background:${marketing ? "#eeeeff" : "transparent"};${marketing ? "border-bottom:1px solid #e0e0fa;border-radius:15px 15px 0 0;" : ""}">
        ${eyebrow ? `<p class="studora-email-eyebrow" style="margin:0 0 16px;font-size:11px;line-height:1.5;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#5b5cf6;">${escapeHtml(eyebrow)}</p>` : ""}
        <h1 class="studora-email-heading${marketing ? " studora-email-heading-marketing" : ""}" style="margin:0;font-size:${marketing ? "38px" : "25px"};line-height:${marketing ? "1.12" : "1.3"};font-weight:700;letter-spacing:${marketing ? "-1.2px" : "-0.5px"};color:#18181b;">${escapeHtml(headline)}</h1>
        ${intro ? `<p class="studora-email-intro" style="margin:16px 0 0;font-size:16px;line-height:1.65;color:#52525b;">${escapeHtml(intro)}</p>` : ""}
      </td></tr>` : ""}
      <tr><td class="studora-email-content" style="padding:${marketing ? "36px 40px 40px" : "24px 36px 32px"};">
        <div class="studora-email-body" style="font-size:16px;line-height:1.75;color:#3f3f46;">${body}</div>
        ${cta ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:28px 0 0;"><tr><td bgcolor="#5b5cf6" style="border-radius:8px;text-align:center;">
          <a class="studora-email-cta" href="${escapeHtml(cta.href)}" style="display:inline-block;border:1px solid #5b5cf6;border-radius:8px;background:#5b5cf6;padding:14px 24px;font-size:15px;font-weight:700;line-height:22px;color:#ffffff;text-decoration:none;text-align:center;mso-padding-alt:0;"><!--[if mso]><i style="mso-font-width:150%;mso-text-raise:22pt;" hidden>&emsp;</i><span style="mso-text-raise:11pt;"><![endif]-->${escapeHtml(cta.label)}<!--[if mso]></span><i style="mso-font-width:150%;" hidden>&emsp;&#8203;</i><![endif]--></a>
        </td></tr></table>` : ""}
        ${footerNote ? `<p class="studora-email-note" style="margin:24px 0 0;font-size:13px;line-height:1.65;color:#71717a;">${escapeHtml(footerNote)}</p>` : ""}
      </td></tr>
    </table>
  </td></tr>
  <tr><td class="studora-email-footer" style="padding:24px 4px 0;font-size:12px;line-height:1.7;color:#71717a;">
    <p style="margin:0;font-weight:700;">Studora</p>
    <p style="margin:4px 0 14px;">Learn, organise, and get more from your academic life.</p>
    <p style="margin:0;">
      <a class="studora-email-link" href="${escapeHtml(getAppUrl("/contact"))}" style="color:#71717a;text-decoration:underline;">Help Centre</a>
      &nbsp;&nbsp;&middot;&nbsp;&nbsp;
      <a class="studora-email-link" href="${escapeHtml(getAppUrl("/privacy"))}" style="color:#71717a;text-decoration:underline;">Privacy</a>
      &nbsp;&nbsp;&middot;&nbsp;&nbsp;
      <a class="studora-email-link" href="${escapeHtml(getAppUrl("/terms"))}" style="color:#71717a;text-decoration:underline;">Terms</a>
    </p>
  </td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>`;
}

export async function sendResendEmail({
  html,
  idempotencyKey,
  subject,
  to,
}: {
  html: string;
  idempotencyKey?: string;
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
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: JSON.stringify({
      from: resendFromEmail,
      html,
      reply_to: replyToEmail ? [replyToEmail] : undefined,
      subject,
      to: [to],
    }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Resend email failed with status ${response.status}: ${errorText}`);
  }
}
