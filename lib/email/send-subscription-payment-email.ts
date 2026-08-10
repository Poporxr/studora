import {
  assertResendRecipientAllowed,
  escapeHtml,
  formatEmailDate,
  getAppUrl,
  renderEmailTable,
  renderStudoraEmail,
  sendResendEmail,
} from "./email-template";

type SubscriptionPaymentEmailInput = {
  amountCents: number;
  currency: string;
  currentPeriodEnd: Date;
  planName: string;
  recipientEmail: string;
  recipientName: string;
};

function formatAmount(amountCents: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    currency,
    style: "currency",
  }).format(amountCents / 100);
}

export async function sendSubscriptionPaymentEmail({
  amountCents,
  currency,
  currentPeriodEnd,
  planName,
  recipientEmail,
  recipientName,
}: SubscriptionPaymentEmailInput) {
  assertResendRecipientAllowed(recipientEmail, "subscription");

  const amount = formatAmount(amountCents, currency);
  const renewalDate = formatEmailDate(currentPeriodEnd);
  const html = renderStudoraEmail({
    body: `
      <p style="margin:0;">Hello ${escapeHtml(recipientName || "there")},</p>
      <p style="margin:22px 0 0;">Your payment was successful and your ${escapeHtml(planName)} subscription is now active. Your Studora plan now includes the premium access attached to your tier.</p>
      ${renderEmailTable([
        { label: "Plan", value: planName },
        { label: "Amount", value: amount },
        { label: "Billing cycle", value: "Monthly" },
        { label: "Next billing date", value: renewalDate },
      ])}
    `,
    cta: {
      href: getAppUrl("/student/settings/subscription"),
      label: "Manage subscription",
    },
    eyebrow: "Subscription",
    footerNote:
      "You can view your receipt, billing details, and renewal status from subscription settings.",
    headline: `Your ${planName} subscription is active`,
    intro: "Everything you need to study smarter, now unlocked.",
  });

  await sendResendEmail({
    html,
    subject: `Your ${planName} subscription is active`,
    to: recipientEmail,
  });
}
