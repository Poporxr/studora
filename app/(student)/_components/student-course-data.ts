export type StudentCourseSummary = {
  href: string;
  level: string;
  code: string;
  title: string;
  progress: number;
  resources: number;
};

export type StudentExploreCourse = {
  href: string;
  code: string;
  title: string;
  meta: string;
  badge: string;
};

export type StudentCourseResource = {
  id: string;
  label: string;
  title: string;
  author: string;
  addedAt: string;
  downloads: string;
  size: string;
};

export type StudentCourseDetail = {
  code: string;
  level: string;
  title: string;
  lecturer: string;
  students: string;
  filters: string[];
  notesFound: string;
  resources: StudentCourseResource[];
};

export const myCourses: StudentCourseSummary[] = [
  {
    href: "/courses/CMP201",
    level: "200 LEVEL",
    code: "CMP 201",
    title: "Data Structures & Algorithms",
    progress: 65,
    resources: 12,
  },
  {
    href: "/courses/CSC203",
    level: "200 LEVEL",
    code: "CSC 203",
    title: "Database Management Systems",
    progress: 40,
    resources: 8,
  },
  {
    href: "/courses/GST101",
    level: "100 LEVEL",
    code: "GST 101",
    title: "Use of English",
    progress: 90,
    resources: 15,
  },
  {
    href: "/courses/MAT201",
    level: "200 LEVEL",
    code: "MAT 201",
    title: "Discrete Mathematics",
    progress: 30,
    resources: 6,
  },
];

export const courseCategories = [
  "Computer Science",
  "Science",
  "Engineering",
  "Management",
];

export const allCourses: StudentExploreCourse[] = [
  {
    href: "/courses/CSC207",
    code: "CSC 207",
    title: "Computer Architecture",
    meta: "200 Level • Prof. S. Okafor",
    badge: "8 New",
  },
  {
    href: "/courses/CIT105",
    code: "CIT 105",
    title: "Introduction to IT",
    meta: "100 Level • Dr. M. Yusuf",
    badge: "5 New",
  },
  {
    href: "/courses/STA201",
    code: "STA 201",
    title: "Probability & Statistics",
    meta: "200 Level • Prof. R. Ahmed",
    badge: "12 New",
  },
];

const courseDetails: Record<string, StudentCourseDetail> = {
  CMP201: {
    code: "CMP 201",
    level: "200 LEVEL",
    title: "Data Structures & Algorithms",
    lecturer: "Prof. A. Ibrahim",
    students: "2,432 Students",
    filters: ["Notes"],
    notesFound: "45 Notes Found",
    resources: [
      {
        id: "cmp201-lecture-notes",
        label: "Lecturer Notes",
        title: "Data Structures Complete Notes.pdf",
        author: "Prof. Ibrahim",
        addedAt: "2 days ago",
        downloads: "3.4K Downloads",
        size: "12.5 MB",
      },
      {
        id: "cmp201-student-summary",
        label: "Student Notes",
        title: "Arrays & Linked Lists Summary.pdf",
        author: "Maryam B.",
        addedAt: "1 week ago",
        downloads: "1.1K Downloads",
        size: "2.8 MB",
      },
      {
        id: "cmp201-handwritten",
        label: "Lecturer Notes",
        title: "Stacks and Queues Handwritten Notes.pdf",
        author: "Prof. Ibrahim",
        addedAt: "2 weeks ago",
        downloads: "2.2K Downloads",
        size: "8.7 MB",
      },
      {
        id: "cmp201-recursion",
        label: "Top Rated",
        title: "Recursion Made Simple.pdf",
        author: "Ahmed T.",
        addedAt: "3 weeks ago",
        downloads: "4.1K Downloads",
        size: "5.6 MB",
      },
    ],
  },
  CSC203: {
    code: "CSC 203",
    level: "200 LEVEL",
    title: "Database Management Systems",
    lecturer: "Dr. K. Balogun",
    students: "1,680 Students",
    filters: ["Notes"],
    notesFound: "28 Notes Found",
    resources: [
      {
        id: "csc203-schema",
        label: "Lecturer Notes",
        title: "Database Schema Design Notes.pdf",
        author: "Dr. Balogun",
        addedAt: "4 days ago",
        downloads: "2.6K Downloads",
        size: "9.1 MB",
      },
      {
        id: "csc203-sql",
        label: "Student Notes",
        title: "SQL Commands Revision Pack.pdf",
        author: "Daniel O.",
        addedAt: "1 week ago",
        downloads: "980 Downloads",
        size: "3.4 MB",
      },
    ],
  },
  GST101: {
    code: "GST 101",
    level: "100 LEVEL",
    title: "Use of English",
    lecturer: "Mrs. L. Obasi",
    students: "3,105 Students",
    filters: ["Notes"],
    notesFound: "19 Notes Found",
    resources: [
      {
        id: "gst101-essay",
        label: "Lecturer Notes",
        title: "Essay Writing Fundamentals.pdf",
        author: "Mrs. Obasi",
        addedAt: "5 days ago",
        downloads: "1.9K Downloads",
        size: "6.2 MB",
      },
    ],
  },
  MAT201: {
    code: "MAT 201",
    level: "200 LEVEL",
    title: "Discrete Mathematics",
    lecturer: "Dr. E. Bello",
    students: "1,254 Students",
    filters: ["Notes"],
    notesFound: "24 Notes Found",
    resources: [
      {
        id: "mat201-logic",
        label: "Lecturer Notes",
        title: "Logic, Sets and Relations Notes.pdf",
        author: "Dr. Bello",
        addedAt: "3 days ago",
        downloads: "1.4K Downloads",
        size: "7.8 MB",
      },
    ],
  },
};

export function normalizeCourseCode(value: string) {
  return value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

export function getCourseDetailByCode(courseCode: string) {
  return courseDetails[normalizeCourseCode(courseCode)] ?? null;
}
