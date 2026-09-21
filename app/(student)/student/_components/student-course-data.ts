export type StudentCourseSummary = {
  id: string;
  levelCode?: string;
  href: string;
  level: string;
  code: string;
  title: string;
  progress: number;
  resources: number;
  activeStudents?: number;
  semester?: string;
  semesterValue?: number | null;
  department?: string;
  trend?: {
    title: string;
    tone: "orange" | "green";
  };
  recentUpload?: {
    title: string;
    uploadedAt: string;
    type: "pdf" | "doc";
    avatarInitials: string[];
    extraAvatars: number;
  };
};

export type StudentExploreCourse = {
  href: string;
  code: string;
  title: string;
  meta: string;
  badge: string;
};

export type StudentCourseResource = {
  thumbnailUrl?: string | null;
  pages?: number | null;
  id: string;
  label: string;
  title: string;
  description?: string;
  author: string;
  addedAt: string;
  downloads: string;
  downloadCount?: number;
  viewCount?: number;
  bookmarkCount?: number;
  size: string;
  isBookmarked?: boolean;
  fileUrl?: string;
  downloadUrl?: string;
};

export type StudentCourseBookmark = {
  id: string;
  label: string;
  title: string;
  source: string;
  savedAt: string;
  detail: string;
  href?: string;
};

export type StudentCourseDetail = {
  id: string;
  description: string | null;
  contributors: { id: string; name: string; imageUrl: string | null; contributions: number }[];
  code: string;
  level: string;
  title: string;
  lecturer: string;
  students: string;
  semester?: string;
  filters: string[];
  notesFound: string;
  resources: StudentCourseResource[];
  bookmarks: StudentCourseBookmark[];
};


export { normalizeCourseCode } from "@/lib/course-code-policy";
