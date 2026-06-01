import type { StudentCourseLibraryResource } from "./student-course-resources-data";

export type StudentDownloadedResource = StudentCourseLibraryResource & {
  course: string;
  downloadedAt: string;
  downloadedAtIso: string;
  resourceHref: string;
};

export const STUDENT_PROFILE_DOWNLOADS_PAGE_SIZE = 4;
