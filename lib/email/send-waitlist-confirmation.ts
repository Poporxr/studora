import {
  assertResendRecipientAllowed,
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
      <p style="margin:22px 0 0;">Your waitlist signup is ready. We will use your details to plan early access and send useful launch updates.</p>
      ${renderEmailTable([
        { label: "Email", value: email },
        { label: "University", value: universityName },
        { label: "Department", value: department },
      ])}
    `,
    eyebrow: "Waitlist",
    footerNote:
      "You do not need to do anything else right now. We will contact you when early access is ready.",
    headline: "Welcome to Studora",
    intro: "Your academic resources, organised in one place.",
  });

  await sendResendEmail({
    html,
    subject: "Welcome to the Studora waitlist",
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
