export type StudentBlogAuthor = {
  name: string;
  role: string;
  initials: string;
  avatarSrc?: string | null;
};

export type StudentBlogArticle = {
  slug: string;
  category: string;
  tag: string;
  title: string;
  excerpt: string;
  description: string;
  publishedAt: string;
  readTime: string;
  author: StudentBlogAuthor;
  imageSrc: string | null;
  imageTone: "violet" | "blue" | "teal" | "amber" | "rose";
  learnings: string[];
  views: number;
  topics: string[];
  sections: Array<{
    heading: string;
    paragraphs: string[];
  }>;
};

function createBlogCover(
  title: string,
  category: string,
  accent: string,
) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700">
      <rect width="1200" height="700" fill="#e2e8f0"/>
      <rect x="44" y="44" width="1112" height="612" rx="32" fill="#f8fafc"/>
      <rect x="92" y="108" width="248" height="34" rx="17" fill="${accent}" fill-opacity="0.14"/>
      <rect x="92" y="182" width="566" height="28" rx="14" fill="#0f172a" fill-opacity="0.14"/>
      <rect x="92" y="228" width="516" height="28" rx="14" fill="#0f172a" fill-opacity="0.1"/>
      <rect x="92" y="274" width="438" height="28" rx="14" fill="#0f172a" fill-opacity="0.08"/>
      <rect x="92" y="474" width="240" height="18" rx="9" fill="#475569" fill-opacity="0.18"/>
      <rect x="92" y="512" width="186" height="18" rx="9" fill="#475569" fill-opacity="0.14"/>
      <circle cx="972" cy="192" r="132" fill="${accent}" fill-opacity="0.12"/>
      <circle cx="1036" cy="284" r="88" fill="${accent}" fill-opacity="0.2"/>
      <circle cx="908" cy="322" r="56" fill="${accent}" fill-opacity="0.1"/>
      <text x="92" y="132" font-family="Arial, sans-serif" font-size="20" font-weight="700" fill="${accent}">${category}</text>
      <text x="92" y="436" font-family="Arial, sans-serif" font-size="48" font-weight="700" fill="#0f172a">${title}</text>
    </svg>
  `;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export const blogCategories = [
  "All",
  "Study Guides",
  "Past Questions",
  "AI Tips",
  "Campus News",
  "Productivity",
] as const;

export const studentBlogArticles: StudentBlogArticle[] = [
  {
    slug: "how-to-pass-cmp-201",
    category: "Study Guides",
    tag: "STUDY GUIDE",
    title: "How to Pass CMP 201 Without Burning Out",
    excerpt:
      "A practical plan for mastering data structures, revision drills, and exam-style practice with less stress.",
    description:
      "This guide breaks CMP 201 into clear weekly actions so you can revise consistently, practice smarter, and stay confident before tests.",
    publishedAt: "May 18, 2026",
    readTime: "5 min read",
    author: {
      name: "Jane Smith",
      role: "Academic Writer",
      initials: "JS",
    },
    imageSrc: createBlogCover(
      "CMP 201 Guide",
      "STUDY GUIDE",
      "#2563eb",
    ),
    imageTone: "blue",
    learnings: [
      "How to split CMP 201 into manageable revision blocks",
      "The fastest way to use notes, past questions, and summaries together",
      "What to prioritize when exam week gets tight",
    ],
    topics: [
      "Revision planning",
      "Algorithm practice",
      "Resource selection",
      "Exam prep routine",
    ],
    views: 1200,
    sections: [
      {
        heading: "Start with the high-yield topics",
        paragraphs: [
          "CMP 201 becomes easier when you stop treating the course like one giant subject. Split it into linked themes such as arrays, linked lists, stacks, queues, recursion, trees, and sorting.",
          "Once those themes are clear, use your notes and materials to build a short checklist for each topic. The goal is not to read everything again. The goal is to identify what you can explain and what still feels weak.",
        ],
      },
      {
        heading: "Use resources in layers",
        paragraphs: [
          "Start with lecture notes for the base understanding, then move to revision summaries for speed, and finally use past questions to test whether you can apply what you read.",
          "Students usually waste time by staying too long in one layer. Notes alone feel productive but do not always prove understanding. Practice reveals the real gaps faster.",
        ],
      },
      {
        heading: "Make your last week tactical",
        paragraphs: [
          "In the final week, focus on active recall, short practice drills, and timed question attempts. Reduce passive reading and increase repetition on the same important patterns.",
          "A smaller list of well-practiced questions is often more useful than trying to touch every page in the resource library.",
        ],
      },
    ],
  },
  {
    slug: "5-ways-to-use-ai-to-study-smarter",
    category: "AI Tips",
    tag: "AI TIPS",
    title: "5 Ways to Use AI to Study Smarter",
    excerpt:
      "Use AI for summaries, self-testing, revision prompts, and breakdowns without letting it replace your actual learning.",
    description:
      "AI works best as a study assistant, not a shortcut. Here is how to make it useful for notes, memory work, and deeper understanding.",
    publishedAt: "May 14, 2026",
    readTime: "4 min read",
    author: {
      name: "Michael Chen",
      role: "Learning Tools Editor",
      initials: "MC",
    },
    views: 1200,
    imageSrc: createBlogCover("Study Smarter", "AI TIPS", "#6366f1"),
    imageTone: "violet",
    learnings: [
      "Where AI saves the most time during revision",
      "How to turn long notes into quick memory prompts",
      "Why self-testing beats simple summarization",
    ],
    topics: [
      "Prompting",
      "Summaries",
      "Flashcards",
      "Self-testing",
    ],
    sections: [
      {
        heading: "Ask for structure, not only answers",
        paragraphs: [
          "The strongest use of AI is turning messy material into cleaner structure. Ask it to group topics, outline a concept, or convert your notes into short checkpoints.",
          "That kind of output makes your next study session easier because you spend less time organizing and more time reviewing.",
        ],
      },
      {
        heading: "Turn explanations into practice",
        paragraphs: [
          "After getting a summary, ask for quiz questions, short-answer prompts, or explain-it-back exercises. This moves you from reading to recall.",
          "If AI gives you a polished explanation, use that as the start of your own understanding, not the final version.",
        ],
      },
    ],
  },
  {
    slug: "tech-week-events-you-shouldnt-miss",
    category: "Campus News",
    tag: "CAMPUS NEWS",
    title: "Tech Week 2024: Events You Shouldn't Miss",
    excerpt:
      "A compact guide to the most useful sessions, networking opportunities, and workshops worth attending this week.",
    description:
      "Tech Week can feel noisy. This list keeps the focus on the sessions and events most likely to help students learn, connect, and build momentum.",
    publishedAt: "May 10, 2026",
    readTime: "3 min read",
    author: {
      name: "Admin",
      role: "Studora Team",
      initials: "ST",
    },
    imageSrc: createBlogCover("Tech Week", "CAMPUS NEWS", "#0f766e"),
    imageTone: "teal",
    views: 1200,
    learnings: [
      "Which sessions are most useful for students",
      "How to pick events without wasting time",
      "Where workshops can add real practical value",
    ],
    topics: [
      "Events",
      "Networking",
      "Workshops",
      "Career growth",
    ],
    sections: [
      {
        heading: "Choose outcomes before events",
        paragraphs: [
          "Pick events based on what you want out of the week: skills, exposure, or contacts. That makes your choices sharper and reduces event fatigue.",
          "A packed schedule looks exciting, but a focused schedule usually leads to better results.",
        ],
      },
      
      {
        heading: "Follow up quickly",
        paragraphs: [
          "The best event value often happens after the event itself. Save notes, connect with people you meet, and turn useful sessions into concrete next steps.",
        ],
      },
    ],
  },
];

export function getStudentBlogArticle(slug: string) {
  return studentBlogArticles.find((article) => article.slug === slug);
}
