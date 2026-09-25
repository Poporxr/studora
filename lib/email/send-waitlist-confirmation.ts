import {
  assertResendRecipientAllowed,
  escapeHtml,
  renderEmailTable,
  renderStudoraEmail,
  resendAdminEmail,
  sendResendEmail,
} from "./email-template";

type WaitlistConfirmationInput = {
  department: string;
  email: string;
  universityName: string;
};

export async function sendWaitlistConfirmationEmail({
  department,
  email,
  universityName,
}: WaitlistConfirmationInput) {
  assertResendRecipientAllowed(email, "confirmation");

  const html = renderStudoraEmail({
    body: `
      <p style="margin:0;">Hello,</p>
      <p style="margin:22px 0 0;">We've received your waitlist registration. We'll keep you updated as Studora gets closer to launch and let you know when access becomes available to you.</p>
      <p style="margin:22px 0 0;">We're building Studora to make finding resources, studying, and getting academic help simpler &mdash; all in one place.</p>
      <p style="margin:22px 0 0;">Email: ${escapeHtml(email)}<br />University: ${escapeHtml(universityName)}<br />Department: ${escapeHtml(department)}</p>
    `,
    eyebrow: "Welcome to Studora",
    footerNote:
      "No action is needed. We'll email you when access becomes available.",
    headline: "You're on the list.",
    intro: "Thanks for joining Studora.",
  });

  await sendResendEmail({
    html,
    subject: "You're on the Studora waitlist",
    to: email,
  });
}

export async function sendWaitlistAdminNotificationEmail({
  department,
  email,
  universityName,
}: WaitlistConfirmationInput) {
  if (!resendAdminEmail) {
    throw new Error("Waitlist admin email env vars are missing.");
  }

  assertResendRecipientAllowed(resendAdminEmail, "waitlist admin");

  const html = renderStudoraEmail({
    body: `
      <p style="margin:0;">A successful waitlist signup was recorded.</p>
      ${renderEmailTable([
        { label: "Email", value: email },
        { label: "University", value: universityName },
        { label: "Department", value: department },
      ])}
    `,
    eyebrow: "Admin notification",
    headline: "New waitlist signup",
    intro: "A student joined the Studora waitlist.",
  });

  await sendResendEmail({
    html,
    subject: "New Studora waitlist signup",
    to: resendAdminEmail,
  });
}
