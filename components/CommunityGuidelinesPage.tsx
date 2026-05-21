import LegalPage from "@/components/LegalPage";

const highlights = [
  "Share course materials only when you have permission or a legitimate academic reason to upload them.",
  "Do not harass, impersonate, threaten, or target students, lecturers, departments, or institutions.",
  "Keep uploads useful, accurate, and safe. Spam, malware, deceptive files, and fake academic documents are not allowed.",
  "Admins may remove content, revoke verification, suspend access, or deactivate accounts when these rules are violated.",
] as const;

const sections = [
  {
    title: "Respectful Participation",
    body: [
      "Studora is built for students to discover resources, ask questions, and collaborate around academic work. Treat other users with respect, even when correcting information or disagreeing with a post.",
      "Do not post harassment, hate, threats, sexually explicit targeting, personal attacks, or private information about another person. Do not impersonate another student, lecturer, admin, department, or institution.",
    ],
  },
  {
    title: "Academic Integrity",
    body: [
      "Use Studora to study, revise, compare notes, and understand course material. Do not use the platform to sell exam leaks, distribute answers for active assessments, misrepresent authorship, or encourage academic misconduct.",
      "Past questions, notes, and study materials should be labeled honestly. If a resource is incomplete, unofficial, AI-assisted, or derived from another source, make that clear in the title, description, or source metadata.",
    ],
  },
  {
    title: "Resource Upload Standards",
    body: [
      "Uploads should be relevant to students and should not contain malware, phishing links, spam, intentionally misleading files, or unrelated promotional content.",
      "Only upload material you created, have permission to share, or reasonably believe can be shared for academic use. If Studora receives a valid complaint or detects misuse, the resource may be removed and your account may be reviewed.",
    ],
  },
  {
    title: "Verification And Identity",
    body: [
      "Verified profiles must represent a real student identity or an approved community contributor status. Do not submit false documents, borrowed IDs, fake matric numbers, or misleading profile information.",
      "Verification can be revoked if the account later violates these guidelines, appears misleading, or no longer meets Studora's trust requirements.",
    ],
  },
  {
    title: "Moderation Actions",
    body: [
      "Admins may warn users, remove content, revoke verification, suspend accounts, or deactivate accounts depending on the severity and repeat pattern of the violation.",
      "When a moderation action is taken, Studora may send an in-app notification and email that explains the reason, the guideline area involved, and a link back to this page for review.",
    ],
  },
] as const;

export default function CommunityGuidelinesPage() {
  return (
    <LegalPage
      eyebrow="Community Guidelines"
      title="How students keep Studora useful and trusted."
      description="These guidelines explain what is expected from students, contributors, and verified members across uploads, profiles, comments, and community activity."
      updatedLabel="May 21, 2026"
      highlights={[...highlights]}
      sections={[...sections]}
    />
  );
}
