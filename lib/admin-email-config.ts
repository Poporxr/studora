export function getAdminEmailSetupIssue() {
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) {
    return "Email delivery is not configured. Set RESEND_API_KEY and RESEND_FROM_EMAIL on the deployed server.";
  }
  if (process.env.RESEND_FROM_EMAIL.toLowerCase().includes("resend.dev")) {
    return "The Resend test sender cannot email your audience. Verify a sending domain and update RESEND_FROM_EMAIL.";
  }
  return null;
}
