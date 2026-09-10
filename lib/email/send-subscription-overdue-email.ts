import {
  assertResendRecipientAllowed,
  escapeHtml,
  formatEmailDate,
  getAppUrl,
  renderEmailTable,
  renderStudoraEmail,
  sendResendEmail,
} from "./email-template";

type SubscriptionOverdueEmailInput = {
  overdueSince: Date;
  planName: string;
  recipientEmail: string;
  recipientName: string;
  stage: "initial" | "reminder" | "expired";
};

function getStageCopy(stage: SubscriptionOverdueEmailInput["stage"], planName: string) {
  if (stage === "expired") {
    return {
      body: `Your ${planName} subscription was not renewed within the grace period, so your Studora plan has been moved back to Free.`,
      footerNote:
        "You can resubscribe any time. A successful Paystack payment will restore the paid plan attached to your checkout.",
      headline: "Your Studora plan moved to Free",
      intro: "Your paid access has ended for now.",
      subject: "Your Studora plan has moved to Free",
    };
  }

  if (stage === "reminder") {
    return {
      body: `Your ${planName} renewal is still unpaid. Please renew through Paystack to keep your paid Studora access active.`,
      footerNote:
        "If you use bank transfer, USSD, or another Paystack method, start a new checkout and complete the payment there.",
      headline: "Your Studora renewal is still due",
      intro: "Your paid access is still in its grace period.",
      subject: "Reminder: renew your Studora plan",
    };
  }

  return {
    body: `Your ${planName} renewal payment did not complete. Please renew through Paystack to keep your paid Studora access active.`,
    footerNote:
      "This message covers card, bank transfer, USSD, and other Paystack methods. Access is restored after Studora verifies a successful payment.",
    headline: "Your Studora renewal needs attention",
    intro: "Your plan is overdue, but you still have a short grace period.",
    subject: "Your Studora renewal needs attention",
  };
}

export async function sendSubscriptionOverdueEmail({
  overdueSince,
  planName,
  recipientEmail,
  recipientName,
  stage,
}: SubscriptionOverdueEmailInput) {
  assertResendRecipientAllowed(recipientEmail, "subscription overdue");

  const copy = getStageCopy(stage, planName);
  const html = renderStudoraEmail({
    body: `
      <p style="margin:0;">Hello ${escapeHtml(recipientName || "there")},</p>
      <p style="margin:22px 0 0;">${escapeHtml(copy.body)}</p>
      ${renderEmailTable([
        { label: "Plan", value: planName },
        { label: "Status", value: stage === "expired" ? "Moved to Free" : "Payment due" },
        { label: "Overdue since", value: formatEmailDate(overdueSince) },
      ])}
    `,
    cta: {
      href: getAppUrl("/student/settings/subscription"),
      label: stage === "expired" ? "Resubscribe" : "Renew subscription",
    },
    eyebrow: "Subscription",
    footerNote: copy.footerNote,
    headline: copy.headline,
    intro: copy.intro,
  });

  await sendResendEmail({
    html,
    subject: copy.subject,
    to: recipientEmail,
  });
}
