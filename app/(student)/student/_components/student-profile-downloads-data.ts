import type { StudentCourseLibraryResource } from "./student-course-resources-data";

export type StudentDownloadedResource = StudentCourseLibraryResource & {
  course: string;
  downloadedAt: string;
  downloadedAtIso: string;
};

export const STUDENT_PROFILE_DOWNLOADS_PAGE_SIZE = 4;

export const studentDownloadedResources: StudentDownloadedResource[] = [
  {
    id: "1",
    title: "Data Structures Complete Notes.pdf",
    type: "Lecturer Notes",
    author: "Prof. A. Ibrahim",
    uploadedAt: "2 days ago",
    downloads: "3.4K Downloads",
    size: "12.5 MB",
    verified: true,
    course: "CMP 201",
    downloadedAt: "Today, 8:14 AM",
    downloadedAtIso: "2026-04-22T08:14:00+01:00",
  },
  {
    id: "2",
    title: "Arrays & Linked Lists Summary.pdf",
    type: "Student Notes",
    author: "Maryam B.",
    uploadedAt: "1 week ago",
    downloads: "1.1K Downloads",
    size: "2.8 MB",
    course: "CMP 201",
    downloadedAt: "Yesterday, 6:40 PM",
    downloadedAtIso: "2026-04-21T18:40:00+01:00",
  },
  {
    id: "3",
    title: "CMP 201 Past Questions 2019 - 2023.zip",
    type: "Past Questions",
    author: "Dept. of Computer Science",
    uploadedAt: "1 week ago",
    downloads: "5.7K Downloads",
    size: "28.3 MB",
    course: "CMP 201",
    downloadedAt: "Apr 20, 2:18 PM",
    downloadedAtIso: "2026-04-20T14:18:00+01:00",
  },
  {
    id: "4",
    title: "Week 5 - Linked Lists Implementation.pdf",
    type: "PDFs",
    author: "Prof. A. Ibrahim",
    uploadedAt: "2 days ago",
    downloads: "1.2K Downloads",
    size: "4.8 MB",
    verified: true,
    course: "CSC 203",
    downloadedAt: "Apr 18, 9:05 PM",
    downloadedAtIso: "2026-04-18T21:05:00+01:00",
  },
  {
    id: "5",
    title: "Lecture 7 - Trees & Binary Search Trees.pptx",
    type: "Slides",
    author: "Ahmed T.",
    uploadedAt: "3 days ago",
    downloads: "934 Downloads",
    size: "6.2 MB",
    course: "CSC 203",
    downloadedAt: "Apr 17, 11:26 AM",
    downloadedAtIso: "2026-04-17T11:26:00+01:00",
  },
  {
    id: "6",
    title: "Time Complexity Big-O Cheat Sheet.pdf",
    type: "Cheat Sheet",
    author: "Maryam B.",
    uploadedAt: "1 week ago",
    downloads: "2.1K Downloads",
    size: "1.3 MB",
    course: "MAT 201",
    downloadedAt: "Apr 14, 5:52 PM",
    downloadedAtIso: "2026-04-14T17:52:00+01:00",
  },
];
