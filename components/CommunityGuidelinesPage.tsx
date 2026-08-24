import LegalPage from "@/components/LegalPage";

const highlights = [
  "Studora is for academic resources, student discussion, profile activity, and study support, not unsafe or abusive posting.",
  "Posts, post images, comments, profile photos, and uploaded materials must stay respectful, lawful, and academically useful.",
  "Some content may be checked automatically before it is visible. Rejected content is hidden from everyone, including the author.",
  "Violations can create warnings, rolling 365-day points, suspension, deactivation, or admin review.",
] as const;

const sections = [
  {
    title: "Respectful Participation",
    body: [
      "Treat other users, lecturers, departments, institutions, and communities with respect. Do not harass, threaten, impersonate, shame, stalk, or target people because of identity, school, department, religion, gender, disability, nationality, or other protected or sensitive traits.",
      "Do not share private information, sexually exploitative material, graphic violence, credible threats, scams, spam, malware, phishing links, or content that encourages self-harm, illegal activity, or real-world harm.",
    ],
  },
  {
    title: "Academic Integrity",
    body: [
      "Use Studora to study, revise, compare notes, understand course material, and collaborate responsibly. Do not sell exam leaks, distribute answers for active assessments, misrepresent authorship, or encourage academic misconduct.",
      "Past questions, notes, handouts, slides, PDFs, and study materials should be labeled honestly. If a resource is incomplete, unofficial, AI-assisted, copied from another source, or only useful for a specific school or course, make that clear.",
    ],
  },
  {
    title: "Posts, Comments, And Uploads",
    body: [
      "Posts, polls, quizzes, comments, profile photos, and resource uploads should add academic or community value. Low-effort spam, bait, deceptive titles, fake resources, unrelated promotion, and repeated disruptive posting may be removed.",
      "Only upload material you created, have permission to share, or reasonably believe can be shared for academic use. If Studora receives a valid complaint or detects misuse, the content may be hidden and your account may be reviewed.",
    ],
  },
  {
    title: "Automated Moderation",
    body: [
      "Studora may use automated moderation providers and admin review for social posts, post images, profile photos, and other safety-sensitive content. New content may be accepted by the app but kept hidden internally until it passes review.",
      "Rejected content is not shown to normal users, including the author, and direct links or API access may be blocked. Studora may retain hidden records for audit, safety enforcement, appeals, legal compliance, and abuse prevention.",
      "If content is removed or needs review because of a policy issue, Studora will notify the affected user with the policy area, consequence, score band where relevant, and a path to request review when available.",
    ],
  },
  {
    title: "Violation Points And Account Actions",
    body: [
      "Studora may assign rolling violation points that expire individually after 365 days. Mild issues may add 1 point, standard removals may add 3 points, and severe safety violations may add 5 points or trigger immediate restriction.",
      "A user may receive a warning around 3 active points, a final warning around 6 points, suspension around 9 points, and deactivation or admin review around 12 points. Severe content involving child safety, credible threats, or extreme explicit or violent material may be escalated immediately.",
      "Admins may warn users, remove or hide content, flag comments, revoke verification, restrict features, suspend accounts, deactivate accounts, or refer an issue for review depending on severity and repeat behavior.",
    ],
  },
  {
    title: "Questions And Review",
    body: [
      "If you believe a moderation action was wrong, use the available appeal or review path in the app, or contact Studora at contact@studora.com.ng with enough detail to identify the account, content, and action.",
      "These guidelines may be updated as Studora adds more web and mobile features, moderation coverage, academic workflows, or safety requirements.",
    ],
  },
] as const;

export default function CommunityGuidelinesPage() {
  return (
    <LegalPage
      eyebrow="Community Guidelines"
      title="How students keep Studora trusted."
      description="These guidelines explain what is expected across Studora web, mobile, posts, comments, profiles, resource uploads, Sage use, and community activity."
      updatedLabel="August 24, 2026"
      highlights={[...highlights]}
      sections={[...sections]}
    />
  );
}
