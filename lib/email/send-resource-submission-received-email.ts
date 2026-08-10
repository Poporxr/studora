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
      <p style="margin:22px 0 0;">We received your resource submission. An admin will review it before it appears in Studora resources.</p>
      ${renderEmailTable([
        { label: "Resource", value: submissionTitle },
        { label: "Course", value: courseCode || "Not specified" },
        { label: "Category", value: category },
      ])}
    `,
    eyebrow: "Upload received",
    footerNote: "You will get another email when the review is complete.",
    headline: "Your resource is waiting for review",
    intro: "Your upload has been recorded on Studora.",
  });

  await sendResendEmail({
    html,
    subject: "Your Studora resource upload was received",
    to: recipientEmail,
  });
}
