import {
  assertResendRecipientAllowed,
  escapeHtml,
  renderEmailTable,
  renderStudoraEmail,
  sendResendEmail,
} from "./email-template";

type ResourceSubmissionReceivedEmailInput = {
  category: string;
  courseCode: string;
  recipientEmail: string;
  recipientName: string;
  submissionTitle: string;
};

export async function sendResourceSubmissionReceivedEmail({
  category,
  courseCode,
  recipientEmail,
  recipientName,
  submissionTitle,
}: ResourceSubmissionReceivedEmailInput) {
  assertResendRecipientAllowed(recipientEmail, "resource upload");

  const html = renderStudoraEmail({
    body: `
      <p style="margin:0;">Hello ${escapeHtml(recipientName)},</p>
      <p style="margin:22px 0 0;">We've received <strong>${escapeHtml(submissionTitle)}</strong> and it's now awaiting review.</p>
      <p style="margin:22px 0 0;">We review submitted resources before making them available to other students to help keep the Studora library useful and reliable.</p>
      ${renderEmailTable([
        { label: "Resource", value: submissionTitle },
        { label: "Course", value: courseCode || "Not specified" },
        { label: "Category", value: category },
      ])}
    `,
    eyebrow: "Submission received",
    footerNote: "We'll email you again when the review is complete.",
    headline: "Thanks for contributing to Studora.",
  });

  await sendResendEmail({
    html,
    subject: "We received your resource submission",
    to: recipientEmail,
  });
}
