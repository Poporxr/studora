import {
  assertResendRecipientAllowed,
  escapeHtml,
  getAppUrl,
  renderStudoraEmail,
  sendResendEmail,
} from "./email-template";

type StudentVerificationEmailInput = {
  recipientEmail: string;
  recipientName: string;
};

export async function sendStudentVerificationApprovedEmail({
  recipientEmail,
  recipientName,
}: StudentVerificationEmailInput) {
  assertResendRecipientAllowed(recipientEmail, "verification");

  const html = renderStudoraEmail({
    body: `
      <p style="margin:0;">Hello ${escapeHtml(recipientName)},</p>
      <p style="margin:22px 0 0;">Your student information has been successfully verified.</p>
      <p style="margin:22px 0 0;">Your profile now has verified status, so other students can recognise you as a verified member of the Studora community.</p>
    `,
    cta: {
      href: getAppUrl("/student/profile"),
      label: "View profile",
    },
    eyebrow: "Verification complete",
    headline: "You're verified.",
  });

  await sendResendEmail({
    html,
    subject: "Your Studora profile is verified",
    to: recipientEmail,
  });
}
