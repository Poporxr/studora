export type StudentSearchResource = {
  id: string;
  href: string;
  title: string;
  description: string;
  thumbnailUrl?: string | null;
  previewPages?: { imageUrl: string; width: number; height: number; pageNumber: number }[];
  kind?: string;
  universityId?: string;
  university?: string;
  type: string;
  fileType: string;
  size: string;
  pages?: string;
  courseCode?: string;
  courseTitle?: string;
  department: string;
  author: string;
  authorHref?: string;
  authorImageUrl?: string | null;
  handle: string;
  uploadedAt: string;
  views: string;
  downloads: string;
  bookmarks: string;
  tags: string[];
};

export type StudentSearchCourse = {
  id: string;
  href: string;
  code: string;
  title: string;
  department: string;
  level?: string;
  resources: number;
  active: number;
};

export type StudentSearchPerson = {
  id: string;
  href: string;
  name: string;
  handle: string;
  department: string;
  level?: string;
  university: string;
  universityId?: string;
  meta: string;
  avatar: string;
  imageUrl: string | null;
  isVerified: boolean;
};

export type StudentSearchUniversity = {
  id: string;
  name: string;
  shortName: string | null;
  logoUrl: string | null;
  location: string;
  isVerified: boolean;
};

export type DiscoveryCategory = "resources" | "posts" | "people" | "courses" | "universities";
export type DiscoveryMode = "for-you" | "trending" | "university";

export type StudentSearchPageData = {
  posts: StudentSearchResource[];
  nextCursors: Record<DiscoveryCategory, string | null>;
  universities: StudentSearchUniversity[];
  resources: StudentSearchResource[];
  courses: StudentSearchCourse[];
  people: StudentSearchPerson[];
  trending: Array<{
    label: string;
    count: string;
  }>;
  fallbackRecentSearches: string[];
};
