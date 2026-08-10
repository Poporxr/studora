import LegalPage from "@/components/LegalPage";

const highlights = [
  "Using Studora means using the product responsibly and in line with applicable law and platform rules.",
  "Students remain responsible for the content they upload, submit, or generate through the platform.",
  "Studora may change or remove features, pricing, access levels, or product availability over time.",
  "Accounts or access may be limited or removed when product misuse, abuse, or policy violations are found.",
] as const;

const sections = [
  {
    title: "Using Studora",
    body: [
      "Studora is provided to help students organize coursework, use study tools, save useful outputs, and manage academic workflows more effectively.",
      "By using the website or product, you agree to use it lawfully, respectfully, and in a way that does not interfere with the safety, stability, or normal use of the platform by others.",
    ],
  },
  {
    title: "Accounts and Access",
    body: [
      "If Studora offers accounts, students are responsible for maintaining accurate account information and protecting their login credentials.",
      "Studora may suspend, restrict, or remove access where misuse, fraud, security risk, abuse of the tools, or material violations of these terms are identified.",
    ],
  },
  {
    title: "Student Content and Tool Output",
    body: [
      "Students remain responsible for the notes, files, prompts, documents, and other content they upload or submit through the platform.",
      "Sage-generated summaries, practice questions, flashcards, or other outputs are meant to support study activity, but students should still review important academic work carefully rather than relying on generated output without checking it.",
    ],
  },
  {
    title: "Product Changes and Availability",
    body: [
      "Studora may update, improve, limit, pause, or remove features, access levels, pricing, waitlist flows, and product experiences over time as the platform evolves.",
      "We aim to keep the product available and useful, but we do not guarantee uninterrupted availability, error-free operation, or permanent access to every current feature or workflow.",
    ],
  },
  {
    title: "Liability and Contact",
    body: [
      "Studora is offered on an as-available basis to the extent permitted by law. We aim for quality and reliability, but cannot promise that the product will always be complete, uninterrupted, or suitable for every academic use case.",
      "If you have questions about these terms, pricing, product use, or account concerns, the contact page is the best place to reach the Studora team.",
    ],
  },
] as const;

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Terms of Service"
      title="The main rules for using Studora."
      description="These terms outline the general expectations for using Studora, including responsible product use, student content responsibilities, account access, and how the service may change over time."
      updatedLabel="April 24, 2026"
      highlights={[...highlights]}
      sections={[...sections]}
    />
  );
}
