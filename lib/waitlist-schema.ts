import { z } from "zod";

function normalizeText(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

export const waitlistSchema = z.object({
  department: z
    .string()
    .transform(normalizeText)
    .pipe(
      z
        .string()
        .min(2, "Enter your department.")
        .max(120, "Department is too long."),
    ),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid email address.").max(180, "Email is too long.")),
  universityName: z
    .string()
    .transform(normalizeText)
    .pipe(
      z
        .string()
        .min(2, "Enter your university name.")
        .max(160, "University name is too long."),
    ),
});

export type WaitlistInput = z.input<typeof waitlistSchema>;
export type WaitlistValues = z.output<typeof waitlistSchema>;
