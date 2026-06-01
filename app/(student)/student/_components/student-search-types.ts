export type StudentSearchResource = {
  id: string;
  href: string;
  title: string;
  description: string;
  type: string;
  fileType: string;
  size: string;
  pages?: string;
  courseCode?: string;
  courseTitle?: string;
  department: string;
  author: string;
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
  meta: string;
  avatar: string;
  imageUrl: string | null;
  isVerified: boolean;
};

export type StudentSearchPageData = {
  resources: StudentSearchResource[];
  courses: StudentSearchCourse[];
  people: StudentSearchPerson[];
  trending: Array<{
    label: string;
    count: string;
  }>;
  fallbackRecentSearches: string[];
};
