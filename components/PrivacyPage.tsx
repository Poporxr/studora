import LegalPage from "@/components/LegalPage";

const highlights = [
  "Studora only asks for information that supports account access, student workflows, and product improvement.",
  "Usage data may be used to understand feature demand, platform stability, and how students interact with tools.",
  "Students can contact Studora for questions about privacy, account data, or how information is handled.",
  "Studora aims to use reasonable security practices, but no online platform can promise absolute security.",
] as const;

const sections = [
  {
    title: "Information We Collect",
    body: [
      "Studora may collect information students provide directly, such as name, email address, school details, contact submissions, waitlist responses, and account-related information used to access the platform.",
      "We may also collect product usage information such as tool activity, saved sessions, page interactions, device information, and general analytics that help us understand what parts of the product are useful and where students experience friction.",
    ],
  },
  {
    title: "How We Use Information",
    body: [
      "We use information to operate the product, improve reliability, respond to support requests, personalize student workflows, and understand which features are being used or requested most often.",
      "If a student joins the waitlist or contacts Studora, we may use that information to send product updates, onboarding information, or responses related to the request they made.",
    ],
  },
  {
    title: "Sharing and Disclosure",
    body: [
      "Studora does not aim to sell personal information. Information may be shared with service providers or infrastructure partners only when needed to run the platform, support the product, or meet legal obligations.",
      "We may also disclose information when required to comply with law, protect users, respond to fraud or abuse, or defend the rights and safety of Studora and its community.",
    ],
  },
  {
    title: "Retention and Security",
    body: [
      "We keep information only for as long as it is reasonably needed for product operations, legal compliance, support, analytics, or account continuity.",
      "Studora uses reasonable administrative and technical safeguards designed to protect information, but no storage system, transmission method, or internet-connected service can be guaranteed to be fully secure.",
    ],
  },
  {
    title: "Your Choices",
    body: [
      "Students can contact Studora to ask questions about account data, privacy concerns, or changes to contact preferences. Where practical, we will review and respond to reasonable privacy-related requests.",
      "If Studora expands into additional regions or regulatory contexts, this privacy page may be updated to reflect new data handling requirements or rights frameworks.",
    ],
  },
] as const;

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy Policy"
      title="How Studora handles privacy across the product."
      description="This page explains the general categories of information Studora may collect, why that information is used, and the principles guiding how data is handled across the website and student platform."
      updatedLabel="April 24, 2026"
      highlights={[...highlights]}
      sections={[...sections]}
    />
  );
}
