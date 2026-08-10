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
      <p style="margin:22px 0 0;">An admin has verified your student profile. Your verified badge can now appear across your Studora profile, feed posts, and search results.</p>
    `,
    cta: {
      href: getAppUrl("/student/profile"),
      label: "Open profile",
    },
    eyebrow: "Verification",
    headline: "Your student profile is verified",
    intro: "Your Studora identity is now confirmed.",
  });

  await sendResendEmail({
    html,
    subject: "Your Studora student profile is verified",
    to: recipientEmail,
  });
}
