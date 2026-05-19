type WaitlistConfirmationInput = {
  department: string;
  email: string;
  universityName: string;
};

const adminEmail = process.env.ADMIN_EMAIL;
const resendApiKey = process.env.RESEND_API_KEY;
const resendFromEmail = process.env.RESEND_FROM_EMAIL;
const replyToEmail = process.env.REPLY_TO;

function usesResendDevSender() {
  return resendFromEmail?.includes("resend.dev") ?? false;
}

function assertResendRecipientAllowed(recipientEmail: string) {
  if (!usesResendDevSender()) {
    return;
  }

  if (!adminEmail) {
    throw new Error(
      "RESEND_FROM_EMAIL is using the resend.dev test domain. Verify a sending domain in Resend before sending confirmation emails to user addresses.",
    );
  }

  if (recipientEmail.toLowerCase() !== adminEmail.toLowerCase()) {
    throw new Error(
      "RESEND_FROM_EMAIL is using the resend.dev test domain. Resend will only deliver test emails to your own verified address until you verify a sending domain.",
    );
  }
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function sendWaitlistConfirmationEmail({
  department,
  email,
  universityName,
}: WaitlistConfirmationInput) {
  if (!resendApiKey || !resendFromEmail) {
    throw new Error("Waitlist email env vars are missing.");
  }

  assertResendRecipientAllowed(email);

  const safeDepartment = escapeHtml(department);
  const safeEmail = escapeHtml(email);
  const safeUniversityName = escapeHtml(universityName);

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: resendFromEmail,
      to: [email],
      reply_to: replyToEmail ? [replyToEmail] : undefined,
      subject: "Welcome to the Studora waitlist 🎓",
      html: `
        <div style="margin:0;background:#f8fafc;padding:32px 16px;font-family:Inter,'Plus Jakarta Sans',Arial,sans-serif;color:#0f172a;">
          <div style="margin:0 auto;max-width:580px;overflow:hidden;border:1px solid #e2e8f0;border-radius:24px;background:#ffffff;box-shadow:0 18px 44px rgba(15,23,42,0.08);">
            
            <div style="height:6px;background:linear-gradient(90deg,#4f46e5 0%,#06b6d4 100%);"></div>

            <div style="padding:34px 28px;">
              <div style="display:inline-block;border:1px solid #c7d2fe;border-radius:999px;background:#eef2ff;padding:7px 12px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#4f46e5;">
                Waitlist Confirmed
              </div>

              <h1 style="margin:18px 0 0;font-size:28px;line-height:1.15;letter-spacing:-0.04em;color:#0f172a;">
                You’re officially on the Studora waitlist.
              </h1>

              <p style="margin:16px 0 0;font-size:15px;line-height:1.75;color:#475569;">
                Thanks for joining early. Studora is being built to help students stay organized, access useful academic resources, and study smarter from one simple place.
              </p>

              <div style="margin-top:24px;border:1px solid #e2e8f0;border-radius:20px;background:#f8fafc;padding:20px;">
                <p style="margin:0 0 14px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#6366f1;">
                  Your details
                </p>

                <div style="border-top:1px solid #e2e8f0;padding-top:14px;">
                  <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#0f172a;">
                    <strong>Email:</strong> ${safeEmail}
                  </p>
                  <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#0f172a;">
                    <strong>University:</strong> ${safeUniversityName}
                  </p>
                  <p style="margin:0;font-size:14px;line-height:1.6;color:#0f172a;">
                    <strong>Department:</strong> ${safeDepartment}
                  </p>
                </div>
              </div>

              <div style="margin-top:24px;border-radius:18px;background:#eef2ff;padding:18px;border:1px solid #c7d2fe;">
                <h2 style="margin:0 0 8px;font-size:15px;line-height:1.4;color:#312e81;">
                  What happens next?
                </h2>
                <p style="margin:0;font-size:14px;line-height:1.75;color:#475569;">
                  We’ll use your university and department to understand where student interest is strongest, plan early access properly, and send only useful updates about Studora’s launch.
                </p>
              </div>

              <p style="margin:24px 0 0;font-size:14px;line-height:1.75;color:#475569;">
                You don’t need to do anything else right now. When early access is ready, we’ll contact you through this email.
              </p>

              <p style="margin:20px 0 0;font-size:13px;line-height:1.7;color:#64748b;">
                Thanks for being part of the early Studora community.
              </p>
            </div>
          </div>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Resend email request failed with status ${response.status}: ${errorText}`,
    );
  }
}

export async function sendWaitlistAdminNotificationEmail({
  department,
  email,
  universityName,
}: WaitlistConfirmationInput) {
  if (!resendApiKey || !resendFromEmail || !adminEmail) {
    throw new Error("Waitlist admin email env vars are missing.");
  }

  assertResendRecipientAllowed(adminEmail);

  const safeDepartment = escapeHtml(department);
  const safeEmail = escapeHtml(email);
  const safeUniversityName = escapeHtml(universityName);

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: resendFromEmail,
      to: [adminEmail],
      reply_to: replyToEmail ? [replyToEmail] : undefined,
      subject: "New Studora waitlist signup",
      html: `
        <div style="margin:0;background:#f8fafc;padding:32px 16px;font-family:Inter,'Plus Jakarta Sans',Arial,sans-serif;color:#0f172a;">
          <div style="margin:0 auto;max-width:560px;overflow:hidden;border:1px solid #e2e8f0;border-radius:24px;background:#ffffff;box-shadow:0 18px 44px rgba(15,23,42,0.08);">
            <div style="height:6px;background:linear-gradient(90deg,#0f172a 0%,#4f46e5 100%);"></div>
            <div style="padding:32px 28px;">
              <div style="display:inline-block;border:1px solid #cbd5e1;border-radius:999px;background:#f8fafc;padding:7px 12px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#334155;">
                Admin Notification
              </div>
              <h1 style="margin:18px 0 0;font-size:28px;line-height:1.15;letter-spacing:-0.04em;color:#0f172a;">
                A new student joined the waitlist.
              </h1>
              <p style="margin:16px 0 0;font-size:15px;line-height:1.75;color:#475569;">
                A successful waitlist signup was recorded and the student confirmation email flow has been triggered.
              </p>

              <div style="margin-top:24px;border:1px solid #e2e8f0;border-radius:18px;background:#f8fafc;padding:18px 18px 8px;">
                <div style="margin:0 0 14px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#4f46e5;">
                  Signup details
                </div>
                <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#0f172a;"><strong>Email:</strong> ${safeEmail}</p>
                <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#0f172a;"><strong>University:</strong> ${safeUniversityName}</p>
                <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#0f172a;"><strong>Department:</strong> ${safeDepartment}</p>
              </div>
            </div>
          </div>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Resend admin email request failed with status ${response.status}: ${errorText}`,
    );
  }
}
