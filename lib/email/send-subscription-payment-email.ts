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
      <p style="margin:22px 0 0;">Your payment was successful and your Studora account has been upgraded to ${escapeHtml(planName)}.</p>
      <p style="margin:22px 0 0;">You now have access to all features included with your plan.</p>
      ${renderEmailTable([
        { label: "Plan", value: planName },
        { label: "Amount", value: amount },
        { label: "Billing", value: "Monthly" },
        { label: "Next billing date", value: renewalDate },
      ])}
    `,
    cta: {
      href: getAppUrl("/student/settings/subscription"),
      label: "Manage subscription",
    },
    eyebrow: "Subscription confirmed",
    footerNote:
      "You can manage your plan, review billing information, and view your subscription status at any time from Settings.",
    headline: `Welcome to ${planName}.`,
    intro: "Your subscription is active and your new features are ready to use.",
  });

  await sendResendEmail({
    html,
    subject: `Your ${planName} subscription is active`,
    to: recipientEmail,
  });
}
