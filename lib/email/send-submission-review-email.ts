import {
  assertResendRecipientAllowed,
  escapeHtml,
  getAppUrl,
  renderEmailTable,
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
  courseCode,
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
  const rows = [
    { label: "Resource", value: submissionTitle },
    { label: "Course", value: courseCode || "Not specified" },
  ];

  if (!isApproved) {
    rows.push({ label: "Reason", value: reason || "No reason provided" });
  }

  const html = renderStudoraEmail({
    body: `
      <p style="margin:0;">Hello ${escapeHtml(recipientName)},</p>
      <p style="margin:22px 0 0;">Your submitted resource has been reviewed by a Studora admin.</p>
      ${renderEmailTable(rows)}
    `,
    cta: {
      href: getAppUrl("/student/resources"),
      label: "Open resources",
    },
    eyebrow: isApproved ? "Submission approved" : "Submission rejected",
    footerNote: isApproved
      ? "Approved resources can now be made available in the resource library."
      : "You can update the resource and submit it again when it is ready.",
    headline: isApproved
      ? "Your resource submission was approved"
      : "Your resource submission was rejected",
    intro: isApproved
      ? "Thanks for contributing to Studora resources."
      : "Your upload needs changes before it can appear in Studora resources.",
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
    subject: "Your Studora submission was approved",
    variant: "approved",
  });
}

export function sendSubmissionRejectedEmail(
  input: SubmissionReviewEmailInput & { reason: string },
) {
  return sendSubmissionReviewEmail({
    ...input,
    subject: "Your Studora submission was rejected",
    variant: "rejected",
  });
}
