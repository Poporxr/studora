import {
  assertResendRecipientAllowed,
  escapeHtml,
  formatEmailDate,
  getAppUrl,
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
      body: `Your ${planName} subscription wasn't renewed, so your account has returned to Studora Free.`,
      followUp: `Your account and existing content remain available. Features included with ${planName} will become available again whenever you resubscribe.`,
      footerNote:
        "You can choose a paid plan again at any time from Billing.",
      headline: "Your account is now on Studora Free.",
      eyebrow: "Subscription update",
      subject: "Your Studora subscription has ended",
    };
  }

  if (stage === "reminder") {
    return {
      body: `Your ${planName} subscription has not yet been renewed.`,
      followUp: "If you'd like to continue with your current plan, open Billing to complete your payment and keep access to its included features.",
      footerNote:
        "If you've already renewed your subscription, no further action is needed.",
      headline: `Renew your subscription to keep using ${planName}`,
      eyebrow: "Billing reminder",
      subject: `Reminder: renew your ${planName} subscription`,
    };
  }

  return {
    body: `We weren't able to complete the renewal payment for your ${planName} subscription.`,
    followUp: "To continue using the features included with your plan, open Billing and complete your renewal.",
    footerNote:
      "If you've already completed your payment, you can disregard this message.",
    headline: `Complete your renewal to keep using ${planName}`,
    eyebrow: "Billing update",
    subject: "We couldn't renew your Studora subscription",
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
      <p style="margin:22px 0 0;">${escapeHtml(copy.followUp)}</p>
      ${stage === "initial" ? `<p style="margin:22px 0 0;">Plan: ${escapeHtml(planName)}<br />Payment status: Unsuccessful<br />Renewal date: ${escapeHtml(formatEmailDate(overdueSince))}</p>` : ""}
    `,
    cta: {
      href: getAppUrl(stage === "expired" ? "/student/settings/subscription" : "/student/settings/billing"),
      label: stage === "expired" ? "View plans" : "Complete renewal",
    },
    eyebrow: copy.eyebrow,
    footerNote: copy.footerNote,
    headline: copy.headline,
  });

  await sendResendEmail({
    html,
    subject: copy.subject,
    to: recipientEmail,
  });
}
