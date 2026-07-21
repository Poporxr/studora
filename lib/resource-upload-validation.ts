import { z } from "zod";
import { validatePublicTextPolicy } from "@/lib/student-content-policy";

function publicTextPolicy(label: string) {
  return (value: string, context: z.RefinementCtx) => {
    const validation = validatePublicTextPolicy(value, label);

    if (!validation.ok) {
      context.addIssue({ code: "custom", message: validation.message });
    }
  };
}

export const resourceUploadTextSchema = z.object({
  category: z.string().trim().min(1, "Choose a category."),
  courseId: z.string().trim(),
  // Free-text course label a student can attach alongside (or instead of) a
  // structured courseId — e.g. quoting the exact course title from their
  // syllabus without forcing it through the crowdsourcing flow.
  courseLabel: z
    .string()
    .trim()
    .max(80, "Course label must be 80 characters or fewer.")
    .superRefine(publicTextPolicy("Course label"))
    .optional(),
  description: z
    .string()
    .trim()
    .min(25, "Description must be at least 25 characters.")
    .max(300, "Description must be 300 characters or fewer.")
    .superRefine(publicTextPolicy("Description")),
  semester: z.string().trim().min(1, "Choose a semester."),
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(120, "Title must be 120 characters or fewer.")
    .superRefine(publicTextPolicy("Title")),
});

export type ResourceUploadTextInput = z.infer<typeof resourceUploadTextSchema>;
