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
    .max(300, "Description must be 300 characters or fewer.")
    .superRefine((value, context) => {
      if (!value) return;
      publicTextPolicy("Description")(value, context);
    })
    .optional()
    .default(""),
  semester: z.string().trim().min(1, "Choose a semester."),
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(120, "Title must be 120 characters or fewer.")
    .superRefine(publicTextPolicy("Title")),
});

const pollLikeOptionsSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, "Options can't be empty.")
      .max(60, "Options must be 60 characters or fewer.")
      .superRefine(publicTextPolicy("Option"))
  )
  .min(2, "Add at least 2 options.")
  .max(5, "You can add up to 5 options.");

/** Body shapes for POST /api/mobile/feed/posts — the lightweight compose flow (text/image/poll/quiz), mirrors lib/feed-types.ts's CreatePostPayload on the mobile side. */
export const createTextPostSchema = z.object({
  kind: z.literal("TEXT"),
  title: z
    .string()
    .trim()
    .max(100, "Title must be 100 characters or fewer.")
    .superRefine(publicTextPolicy("Title"))
    .optional(),
  text: z
    .string()
    .trim()
    .max(1000, "Post must be 1000 characters or fewer.")
    .superRefine(publicTextPolicy("Post")),
  imageDocumentId: z.string().trim().min(1).optional(),
});

export const createPollPostSchema = z.object({
  kind: z.literal("POLL"),
  question: z
    .string()
    .trim()
    .min(1, "Ask a question.")
    .max(150, "Question must be 150 characters or fewer.")
    .superRefine(publicTextPolicy("Question")),
  options: pollLikeOptionsSchema,
  expiresInHours: z.number().int().positive().max(168).optional(),
});

export const createQuizPostSchema = z.object({
  kind: z.literal("QUIZ"),
  question: z
    .string()
    .trim()
    .min(1, "Ask a question.")
    .max(150, "Question must be 150 characters or fewer.")
    .superRefine(publicTextPolicy("Question")),
  options: pollLikeOptionsSchema,
  correctIndex: z.number().int().min(0),
});

export const createPostSchema = z.discriminatedUnion("kind", [
  createTextPostSchema,
  createPollPostSchema,
  createQuizPostSchema,
]);

export type ResourceUploadTextInput = z.infer<typeof resourceUploadTextSchema>;
