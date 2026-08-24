import LegalPage from "@/components/LegalPage";

const highlights = [
  "Use Studora responsibly across the website, mobile app, resources, posts, comments, profiles, Sage, and billing flows.",
  "Students remain responsible for content they upload, submit, post, comment, or generate with help from Sage.",
  "Studora may change features, plans, pricing, limits, availability, and access levels as the product evolves.",
  "Repeated or severe policy violations can lead to warnings, content removal, suspension, deactivation, or admin review.",
] as const;

const sections = [
  {
    title: "Using Studora",
    body: [
      "Studora is provided to help students discover academic resources, discuss useful materials, manage coursework, use Sage for study support, and organize academic workflows across web and mobile.",
      "By using Studora, you agree to use it lawfully, respectfully, and in a way that does not interfere with the safety, stability, payment systems, moderation systems, or normal use of the platform by others.",
    ],
  },
  {
    title: "Accounts And Access",
    body: [
      "Students are responsible for maintaining accurate account information, protecting login access, and keeping academic profile details reasonably truthful.",
      "Studora may suspend, restrict, deactivate, or remove access where we identify fraud, security risk, payment abuse, repeated moderation violations, severe safety issues, or material violations of these terms or the Community Guidelines.",
      "Suspended or deactivated users may be routed through the existing account status and appeal process where review is available.",
    ],
  },
  {
    title: "Student Content",
    body: [
      "Students remain responsible for notes, files, resource uploads, posts, polls, quizzes, comments, profile photos, prompts, documents, and other content they upload, submit, or share through Studora.",
      "Studora may review, hide, reject, remove, flag, or retain content for safety, academic integrity, copyright, fraud prevention, moderation audit, appeals, or legal reasons. Rejected content may be hidden from normal users, including the author.",
      "You must not upload content you do not have permission to share, content that violates the Community Guidelines, malware, phishing material, exam leaks, active assessment answers, or content that causes harm to other users or institutions.",
    ],
  },
  {
    title: "Sage And Generated Output",
    body: [
      "Sage is an AI study assistant intended to support understanding, revision, summaries, practice, and document-based study. Sage output may be incomplete or incorrect, so students should review important academic work carefully.",
      "Plan limits may affect Sage messages, document uploads, input size, post context, bookmark context, saved sessions, and retention. These limits can change as Studora improves reliability, billing, and product fit.",
    ],
  },
  {
    title: "Plans, Pricing, And Payments",
    body: [
      "Studora may offer free and paid plans. Pricing, billing intervals, plan names, Sage limits, included features, promotional access, and provider availability may change over time.",
      "Paid access may be processed through third-party payment providers. Failed, reversed, disputed, fraudulent, or expired payments may affect subscription status or access to paid features.",
    ],
  },
  {
    title: "Product Changes And Contact",
    body: [
      "Studora may update, improve, limit, pause, or remove features, access levels, moderation coverage, pricing, waitlist flows, and product experiences over time as the platform evolves.",
      "Studora is offered on an as-available basis to the extent permitted by law. For questions about these terms, pricing, product use, account concerns, or review requests, contact contact@studora.com.ng.",
    ],
  },
] as const;

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Terms of Service"
      title="The main rules for using Studora."
      description="These terms outline expectations for Studora web and mobile use, student content, Sage, billing, moderation, account access, and product changes."
      updatedLabel="August 24, 2026"
      highlights={[...highlights]}
      sections={[...sections]}
    />
  );
}
