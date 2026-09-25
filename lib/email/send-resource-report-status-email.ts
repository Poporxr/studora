import {
  assertResendRecipientAllowed,
  escapeHtml,
  renderStudoraEmail,
  sendResendEmail,
} from "./email-template";

type ResourceReportStatusEmailInput = {
  recipientEmail: string;
  recipientName: string;
  resourceTitle: string;
  status: "resolved" | "dismissed";
  resolutionNote: string;
};

function getCopy(status: "resolved" | "dismissed") {
  if (status === "resolved") {
    return {
      headline: "We've reviewed your report.",
      closing: "Reports like yours help us maintain the quality and reliability of resources available on Studora.",
      footerNote: "If you believe something still needs our attention, you can contact Studora Support.",
    };
  }

  return {
    headline: "We've completed our review.",
    closing: "Thank you for taking the time to bring it to our attention.",
    footerNote: "If you have additional information that may affect our review, contact Studora Support.",
  };
}

export async function sendResourceReportStatusEmail({
  recipientEmail,
  recipientName,
  resourceTitle,
  status,
  resolutionNote,
}: ResourceReportStatusEmailInput) {
  assertResendRecipientAllowed(recipientEmail, "resource report");

  const copy = getCopy(status);
  const html = renderStudoraEmail({
    body: `
      <p style="margin:0;">Hello ${escapeHtml(recipientName)},</p>
      ${status === "resolved" ? `
        <p style="margin:22px 0 0;">Thanks for reporting <strong>${escapeHtml(resourceTitle)}</strong>.</p>
        <p style="margin:22px 0 0;">We've completed our review and taken the appropriate action based on our resource guidelines.</p>
      ` : `<p style="margin:22px 0 0;">We've reviewed your report concerning <strong>${escapeHtml(resourceTitle)}</strong> and have now closed the report.</p>`}
      ${resolutionNote.trim() ? `<p style="margin:22px 0 0;white-space:pre-line;"><strong>Review note</strong><br />${escapeHtml(resolutionNote)}</p>` : ""}
      <p style="margin:22px 0 0;">${escapeHtml(copy.closing)}</p>
    `,
    footerNote: copy.footerNote,
    eyebrow: "Report update",
    headline: copy.headline,
  });

  await sendResendEmail({
    html,
    subject: "An update on your resource report",
    to: recipientEmail,
  });
}
