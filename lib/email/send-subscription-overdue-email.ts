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
        "Paystack does not automatically retry the missed charge. Open Billing and choose Restart subscription. This stops the old renewal schedule and starts a new paid period after verification.",
      headline: "Your Studora renewal is still due",
      intro: "Your paid access is still in its grace period.",
      subject: "Reminder: renew your Studora plan",
    };
  }

  return {
    body: `Your ${planName} renewal payment did not complete. Please renew through Paystack to keep your paid Studora access active.`,
    footerNote:
      "Studora provides five days from the renewal date to resolve this payment. Paystack does not automatically retry it. Open Billing to restart your subscription.",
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
      href: getAppUrl("/student/settings/billing"),
      label: "Open billing",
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
