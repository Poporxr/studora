export type StudentSavedItemKind =
  | "Lecture Notes"
  | "Past Questions"
  | "Slides"
  | "Blog Article";

export type StudentSavedItem = {
  id: string;
  title: string;
  kind: StudentSavedItemKind;
  course: string;
  savedAt: string;
  savedAtIso: string;
  note: string;
  verified?: boolean;
  href: string;
};

export const STUDENT_PROFILE_SAVED_PAGE_SIZE = 4;

export const studentSavedItems: StudentSavedItem[] = [
  {
    id: "saved-1",
    title: "Data Structures Complete Notes.pdf",
    kind: "Lecture Notes",
    course: "CMP 201",
    savedAt: "Today, 9:10 AM",
    savedAtIso: "2026-04-22T09:10:00+01:00",
    note: "Pinned from course resources for quick revision.",
    verified: true,
    href: "/student/courses/CMP201/resources",
  },
  {
    id: "saved-2",
    title: "CMP 201 Past Questions 2019 - 2023.zip",
    kind: "Past Questions",
    course: "CMP 201",
    savedAt: "Yesterday, 7:42 PM",
    savedAtIso: "2026-04-21T19:42:00+01:00",
    note: "Saved for weekend timed practice.",
    href: "/student/resources/cmp201-past-questions",
  },
  {
    id: "saved-3",
    title: "Lecture 7 - Trees & Binary Search Trees.pptx",
    kind: "Slides",
    course: "CSC 203",
    savedAt: "Apr 20, 3:18 PM",
    savedAtIso: "2026-04-20T15:18:00+01:00",
    note: "Saved from class slides for recap before test.",
    href: "/student/courses/CSC203/resources",
  },
  {
    id: "saved-4",
    title: "How to Pass CMP 201 Without Burning Out",
    kind: "Blog Article",
    course: "Study Guide",
    savedAt: "Apr 19, 8:05 PM",
    savedAtIso: "2026-04-19T20:05:00+01:00",
    note: "Bookmarked from the student blog reading list.",
    href: "/student/blog/how-to-pass-cmp-201",
  },
  {
    id: "saved-5",
    title: "Arrays & Linked Lists Summary.pdf",
    kind: "Lecture Notes",
    course: "CMP 201",
    savedAt: "Apr 18, 12:30 PM",
    savedAtIso: "2026-04-18T12:30:00+01:00",
    note: "Saved as a lightweight revision sheet.",
    href: "/student/courses/CMP201/resources",
  },
  {
    id: "saved-6",
    title: "5 Ways to Use AI to Study Smarter",
    kind: "Blog Article",
    course: "AI Tips",
    savedAt: "Apr 16, 10:14 AM",
    savedAtIso: "2026-04-16T10:14:00+01:00",
    note: "Saved to revisit useful prompt ideas.",
    href: "/student/blog/5-ways-to-use-ai-to-study-smarter",
  },
];
