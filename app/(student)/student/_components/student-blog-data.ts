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
      name: "Studora Team",
      role: "Academic Writer",
      initials: "ST",
    },
    imageSrc: null,
    imageTone: "blue",
    learnings: [
      "How to split CMP 201 into manageable revision blocks",
      "The fastest way to use notes, past questions, and summaries together",
      "What to prioritize when exam week gets tight",
    ],
    topics: ["Revision planning", "Algorithm practice", "Resource selection"],
    views: 0,
    sections: [
      {
        heading: "Start with the high-yield topics",
        paragraphs: [
          "Split the course into linked themes and revise each one with notes, summaries, and practice questions.",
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
      name: "Studora Team",
      role: "Learning Tools Editor",
      initials: "ST",
    },
    views: 0,
    imageSrc: null,
    imageTone: "violet",
    learnings: [
      "Where AI saves the most time during revision",
      "How to turn long notes into quick memory prompts",
      "Why self-testing beats simple summarization",
    ],
    topics: ["Prompting", "Summaries", "Flashcards", "Self-testing"],
    sections: [
      {
        heading: "Ask for structure, not only answers",
        paragraphs: [
          "Use AI to organize messy material into outlines, checkpoints, and practice prompts you can review actively.",
        ],
      },
    ],
  },
  {
    slug: "using-past-questions-well",
    category: "Past Questions",
    tag: "PAST QUESTIONS",
    title: "Using Past Questions Without Memorizing Blindly",
    excerpt:
      "A focused way to learn patterns from old exams while still building real understanding.",
    description:
      "Past questions are strongest when you use them to test reasoning, spot repeated themes, and plan revision.",
    publishedAt: "May 10, 2026",
    readTime: "3 min read",
    author: {
      name: "Studora Team",
      role: "Academic Writer",
      initials: "ST",
    },
    imageSrc: null,
    imageTone: "teal",
    views: 0,
    learnings: [
      "How to spot repeated question patterns",
      "How to review answers without cramming",
      "How to turn weak topics into revision tasks",
    ],
    topics: ["Exams", "Revision", "Practice"],
    sections: [
      {
        heading: "Look for patterns",
        paragraphs: [
          "Group questions by topic and difficulty before trying to answer everything at once.",
        ],
      },
    ],
  },
];
