import { z } from "zod";

export const resourceUploadTextSchema = z.object({
  category: z.string().trim().min(1, "Choose a category."),
  courseId: z.string().trim(),
  description: z
    .string()
    .trim()
    .min(50, "Description must be at least 50 characters.")
    .max(100, "Description must be 100 characters or fewer."),
  semester: z.string().trim().min(1, "Choose a semester."),
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(120, "Title must be 120 characters or fewer."),
});

export type ResourceUploadTextInput = z.infer<typeof resourceUploadTextSchema>;
