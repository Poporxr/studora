export type StudentSavedItemKind =
  | "Lecture Notes"
  | "Past Questions"
  | "Slides"
  | "Blog Article"
  | "Post";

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
