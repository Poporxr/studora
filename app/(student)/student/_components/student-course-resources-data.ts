export type StudentCourseResourceType =
  | "Lecturer Notes"
  | "Student Notes"
  | "Past Questions"
  | "PDFs"
  | "Slides"
  | "Code Template"
  | "Cheat Sheet"
  | "Post";

export type StudentCourseLibraryResource = {
  id: string;
  title: string;
  type: StudentCourseResourceType;
  author: string;
  uploadedAt: string;
  downloads: string;
  size: string;
  verified?: boolean;
  isBookmarked?: boolean;
  fileUrl?: string;
  downloadUrl?: string;
};

export const COURSE_RESOURCES_PAGE_SIZE = 4;

export const COURSE_RESOURCES: StudentCourseLibraryResource[] = [
  {
    id: "1",
    title: "Data Structures Complete Notes.pdf",
    type: "Lecturer Notes",
    author: "Prof. A. Ibrahim",
    uploadedAt: "2 days ago",
    downloads: "3.4K Downloads",
    size: "12.5 MB",
  },
  {
    id: "2",
    title: "Arrays & Linked Lists Summary.pdf",
    type: "Student Notes",
    author: "Maryam B.",
    uploadedAt: "1 week ago",
    downloads: "1.1K Downloads",
    size: "2.8 MB",
  },
  {
    id: "3",
    title: "Stacks and Queues Handwritten Notes.pdf",
    type: "Lecturer Notes",
    author: "Prof. A. Ibrahim",
    uploadedAt: "2 weeks ago",
    downloads: "2.2K Downloads",
    size: "8.7 MB",
  },
  {
    id: "4",
    title: "CMP 201 Past Questions 2019 - 2023.zip",
    type: "Past Questions",
    author: "Dept. of Computer Science",
    uploadedAt: "1 week ago",
    downloads: "5.7K Downloads",
    size: "28.3 MB",
  },
  {
    id: "5",
    title: "Week 5 - Linked Lists Implementation.pdf",
    type: "PDFs",
    author: "Prof. A. Ibrahim",
    uploadedAt: "2 days ago",
    downloads: "1.2K Downloads",
    size: "4.8 MB",
    verified: true,
  },
  {
    id: "6",
    title: "Lecture 7 - Trees & Binary Search Trees.pptx",
    type: "Slides",
    author: "Ahmed T.",
    uploadedAt: "3 days ago",
    downloads: "934 Downloads",
    size: "6.2 MB",
  },
  {
    id: "7",
    title: "C++ Linked List Implementation.cpp",
    type: "Code Template",
    author: "Sarah J.",
    uploadedAt: "5 days ago",
    downloads: "812 Downloads",
    size: "3.1 KB",
  },
  {
    id: "8",
    title: "Time Complexity Big-O Cheat Sheet.pdf",
    type: "Cheat Sheet",
    author: "Maryam B.",
    uploadedAt: "1 week ago",
    downloads: "2.1K Downloads",
    size: "1.3 MB",
  },
  {
    id: "9",
    title: "Binary Trees Complete Notes.pdf",
    type: "Lecturer Notes",
    author: "Prof. A. Ibrahim",
    uploadedAt: "3 weeks ago",
    downloads: "1.8K Downloads",
    size: "5.4 MB",
  },
  {
    id: "10",
    title: "Graph Theory Student Notes.pdf",
    type: "Student Notes",
    author: "Emeka O.",
    uploadedAt: "4 days ago",
    downloads: "670 Downloads",
    size: "3.9 MB",
  },
];

export const COURSE_RESOURCE_FILTERS: Array<{
  label: string;
  value: StudentCourseResourceType | "All";
}> = [
  { label: "All", value: "All" },
  { label: "Lecturer Notes", value: "Lecturer Notes" },
  { label: "Student Notes", value: "Student Notes" },
  { label: "Past Questions", value: "Past Questions" },
  { label: "PDFs", value: "PDFs" },
];
