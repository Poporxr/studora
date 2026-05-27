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
  description: z
    .string()
    .trim()
    .min(50, "Description must be at least 50 characters.")
    .max(100, "Description must be 100 characters or fewer.")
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
