import LegalPage from "@/components/LegalPage";

const highlights = [
  "Cookies and similar technologies may be used to keep the site functioning and improve the product experience.",
  "Some cookies help with preferences, session continuity, security, and performance.",
  "Analytics-related technologies may help Studora understand traffic, feature usage, and product interest.",
  "Students can manage cookies through browser settings, though disabling them may affect some parts of the site.",
] as const;

const sections = [
  {
    title: "What Cookies Are",
    body: [
      "Cookies are small data files stored on a browser or device that help websites remember information across visits or sessions.",
      "Studora may also use similar technologies such as local storage, session identifiers, or analytics tools where they support product reliability, personalization, or measurement.",
    ],
  },
  {
    title: "How Studora Uses Cookies",
    body: [
      "Studora may use cookies to support essential functions like navigation, session continuity, preferences, security, and remembering product settings that improve usability.",
      "We may also use measurement or analytics tools to understand which pages are visited, which product areas receive the most interest, and how students move through the website or app.",
    ],
  },
  {
    title: "Types of Cookies We May Use",
    body: [
      "Essential cookies help the site function properly. Preference cookies help remember interface or session choices. Performance or analytics cookies help us understand usage patterns and improve the product over time.",
      "If Studora adds more advanced integrations, authentication providers, or embedded services, additional cookie types may be introduced and reflected on this page.",
    ],
  },
  {
    title: "Managing Cookies",
    body: [
      "Most browsers allow students to review, block, or delete cookies through browser settings. Students can choose how much cookie access they want to allow.",
      "Blocking some cookies may reduce functionality, affect site performance, or make certain flows less consistent across sessions or devices.",
    ],
  },
  {
    title: "Updates to This Page",
    body: [
      "Studora may update this cookie page as product features, analytics tools, or infrastructure partners change.",
      "When updates are made, the effective date on this page may be revised to reflect the latest version.",
    ],
  },
] as const;

export default function CookiesPage() {
  return (
    <LegalPage
      eyebrow="Cookie Policy"
      title="How Studora uses cookies and similar technologies."
      description="This page explains the general role cookies may play across the Studora website and product, including essential functionality, preferences, analytics, and session continuity."
      updatedLabel="April 24, 2026"
      highlights={[...highlights]}
      sections={[...sections]}
    />
  );
}
