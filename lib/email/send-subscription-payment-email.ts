type SubscriptionPaymentEmailInput = {
  amountCents: number;
  currency: string;
  currentPeriodEnd: Date;
  planName: string;
  recipientEmail: string;
  recipientName: string;
};

const adminEmail = process.env.ADMIN_EMAIL;
const resendApiKey = process.env.RESEND_API_KEY;
const resendFromEmail = process.env.RESEND_FROM_EMAIL;
const replyToEmail = process.env.REPLY_TO;

function usesResendDevSender() {
  return resendFromEmail?.includes("resend.dev") ?? false;
}

function assertResendRecipientAllowed(recipientEmail: string) {
  if (!usesResendDevSender()) {
    return;
  }

  if (!adminEmail) {
    throw new Error(
      "RESEND_FROM_EMAIL is using the resend.dev test domain. Verify a sending domain in Resend before sending subscription emails to user addresses.",
    );
  }

  if (recipientEmail.toLowerCase() !== adminEmail.toLowerCase()) {
    throw new Error(
      "RESEND_FROM_EMAIL is using the resend.dev test domain. Resend will only deliver test emails to your own verified address until you verify a sending domain.",
    );
  }
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatAmount(amountCents: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    currency,
    style: "currency",
  }).format(amountCents / 100);
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export async function sendSubscriptionPaymentEmail({
  amountCents,
  currency,
  currentPeriodEnd,
  planName,
  recipientEmail,
  recipientName,
}: SubscriptionPaymentEmailInput) {
  if (!resendApiKey || !resendFromEmail) {
    throw new Error("Subscription email env vars are missing.");
  }

  assertResendRecipientAllowed(recipientEmail);

  const safeName = escapeHtml(recipientName || "there");
  const safePlanName = escapeHtml(planName);
  const safeAmount = escapeHtml(formatAmount(amountCents, currency));
  const safeRenewalDate = escapeHtml(formatDate(currentPeriodEnd));

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: resendFromEmail,
      reply_to: replyToEmail ? [replyToEmail] : undefined,
      subject: `Your ${safePlanName} subscription is active`,
      to: [recipientEmail],
      html: `
        <div style="margin:0;background:#f8fafc;padding:32px 16px;font-family:Inter,'Plus Jakarta Sans',Arial,sans-serif;color:#0f172a;">
          <div style="margin:0 auto;max-width:580px;overflow:hidden;border:1px solid #bfdbfe;border-radius:24px;background:#ffffff;box-shadow:0 18px 44px rgba(15,23,42,0.08);">
            <div style="height:6px;background:#1d9bf0;"></div>
            <div style="padding:34px 28px;">
              <div style="display:inline-block;border:1px solid #bfdbfe;border-radius:999px;background:#eff6ff;padding:7px 12px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#1d4ed8;">
                Subscription active
              </div>
              <h1 style="margin:18px 0 0;font-size:26px;line-height:1.2;letter-spacing:-0.04em;color:#0f172a;">
                Your Sage access has been upgraded.
              </h1>
              <p style="margin:16px 0 0;font-size:15px;line-height:1.75;color:#475569;">
                Hi ${safeName}, your ${safePlanName} subscription is now active on Studora.
              </p>
              <div style="margin-top:22px;border:1px solid #e2e8f0;border-radius:18px;background:#f8fafc;padding:18px;">
                <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#0f172a;"><strong>Plan:</strong> ${safePlanName}</p>
                <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#0f172a;"><strong>Amount:</strong> ${safeAmount}</p>
                <p style="margin:0;font-size:14px;line-height:1.6;color:#0f172a;"><strong>Next renewal:</strong> ${safeRenewalDate}</p>
              </div>
              <p style="margin:22px 0 0;font-size:13px;line-height:1.7;color:#64748b;">
                You can review billing history and manage your plan from Studora settings.
              </p>
            </div>
          </div>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Resend subscription email failed with status ${response.status}: ${errorText}`,
    );
  }
}
