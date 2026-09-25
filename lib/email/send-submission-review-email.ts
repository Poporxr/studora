import {
  assertResendRecipientAllowed,
  escapeHtml,
  getAppUrl,
  renderStudoraEmail,
  sendResendEmail,
} from "./email-template";

type SubmissionReviewEmailInput = {
  courseCode: string;
  recipientEmail: string;
  recipientName: string;
  reason?: string;
  submissionTitle: string;
};

async function sendSubmissionReviewEmail({
  recipientEmail,
  recipientName,
  reason,
  submissionTitle,
  subject,
  variant,
}: SubmissionReviewEmailInput & {
  subject: string;
  variant: "approved" | "rejected";
}) {
  assertResendRecipientAllowed(recipientEmail, "submission review");

  const isApproved = variant === "approved";
  const html = renderStudoraEmail({
    body: `
      <p style="margin:0;">Hello ${escapeHtml(recipientName)},</p>
      ${isApproved ? `
        <p style="margin:22px 0 0;">Good news &mdash; <strong>${escapeHtml(submissionTitle)}</strong> has been reviewed and approved for Studora.</p>
        <p style="margin:22px 0 0;">Thank you for contributing something that can help other students learn.</p>
      ` : `
        <p style="margin:22px 0 0;">We reviewed <strong>${escapeHtml(submissionTitle)}</strong>, but we're unable to approve it in its current form.</p>
        <p style="margin:22px 0 0;white-space:pre-line;"><strong>Reason</strong><br />${escapeHtml(reason || "We couldn't verify that this resource meets our current submission requirements.")}</p>
        <p style="margin:22px 0 0;">You can make the necessary changes and submit the resource again for review.</p>
      `}
    `,
    cta: {
      href: getAppUrl(isApproved ? "/student/profile?tab=uploads" : "/student/home"),
      label: isApproved ? "View your uploads" : "Open Studora",
    },
    eyebrow: isApproved ? "Submission approved" : "Submission update",
    footerNote: isApproved
      ? "Your approved resource can now be made available in the Studora resource library."
      : undefined,
    headline: isApproved
      ? "Your contribution has been approved."
      : "Your resource needs an update.",
  });

  await sendResendEmail({
    html,
    subject,
    to: recipientEmail,
  });
}

export function sendSubmissionApprovedEmail(input: SubmissionReviewEmailInput) {
  return sendSubmissionReviewEmail({
    ...input,
    subject: "Your resource is now approved",
    variant: "approved",
  });
}

export function sendSubmissionRejectedEmail(
  input: SubmissionReviewEmailInput & { reason: string },
) {
  return sendSubmissionReviewEmail({
    ...input,
    subject: "An update on your resource submission",
    variant: "rejected",
  });
}
