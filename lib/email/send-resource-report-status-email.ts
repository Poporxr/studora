import {
  assertResendRecipientAllowed,
  escapeHtml,
  renderEmailTable,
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
      eyebrow: "Report resolved",
      headline: "Your resource report was reviewed",
      intro:
        "Thanks for helping keep Studora resources useful and trustworthy.",
      subject: "Your resource report has been resolved",
    };
  }

  return {
    eyebrow: "Report closed",
    headline: "Your resource report was reviewed",
    intro:
      "The moderation team reviewed your report and closed the case.",
    subject: "Your resource report has been closed",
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
      <p style="margin:22px 0 0;">Our moderation team finished reviewing your report.</p>
      ${renderEmailTable([
        { label: "Resource", value: resourceTitle },
        { label: "Status", value: status === "resolved" ? "Resolved" : "Closed" },
        { label: "Moderation note", value: resolutionNote },
      ])}
    `,
    footerNote: "If you still have concerns, contact Studora support.",
    eyebrow: copy.eyebrow,
    headline: copy.headline,
    intro: copy.intro,
  });

  await sendResendEmail({
    html,
    subject: copy.subject,
    to: recipientEmail,
  });
}
