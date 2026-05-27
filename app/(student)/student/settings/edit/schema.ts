import { z } from "zod";
import {
  validateDisplayNamePart,
  validateMatricNumberPolicy,
  validatePublicTextPolicy,
  validateUsernamePolicy,
} from "@/lib/student-content-policy";

export const profileImageRules = {
  allowedTypes: ["image/jpeg", "image/png", "image/webp"],
  maxSize: 5 * 1024 * 1024,
};

export const personalProfileSchema = z.object({
  bio: z
    .string()
    .trim()
    .max(300, "Bio must be 300 characters or fewer.")
    .superRefine((value, context) => {
      const validation = validatePublicTextPolicy(value, "Bio");

      if (!validation.ok) {
        context.addIssue({ code: "custom", message: validation.message });
      }
    }),
  firstName: z
    .string()
    .trim()
    .min(1, "First name is required.")
    .max(80, "First name must be 80 characters or fewer.")
    .superRefine((value, context) => {
      const validation = validateDisplayNamePart(value, "First name");

      if (!validation.ok) {
        context.addIssue({ code: "custom", message: validation.message });
      }
    }),
  lastName: z
    .string()
    .trim()
    .min(1, "Last name is required.")
    .max(80, "Last name must be 80 characters or fewer.")
    .superRefine((value, context) => {
      const validation = validateDisplayNamePart(value, "Last name");

      if (!validation.ok) {
        context.addIssue({ code: "custom", message: validation.message });
      }
    }),
  username: z
    .string()
    .trim()
    .max(40, "Username must be 40 characters or fewer.")
    .regex(
      /^[a-zA-Z0-9_.-]*$/,
      "Use only letters, numbers, dots, underscores, or hyphens.",
    )
    .superRefine((value, context) => {
      const validation = validateUsernamePolicy(value);

      if (!validation.ok) {
        context.addIssue({ code: "custom", message: validation.message });
      }
    }),
});

export const academicProfileSchema = z
  .object({
    admissionYear: z
      .string()
      .trim()
      .regex(/^\d{4}$|^$/, "Enter a valid admission year.")
      .refine((value) => {
        if (!value) return true;
        const year = Number(value);
        const currentYear = new Date().getFullYear() + 1;
        return year >= 1950 && year <= currentYear;
      }, "Admission year must be realistic."),
    departmentId: z.string().trim().min(1, "Select your department."),
    facultyId: z.string().trim().min(1, "Select your faculty."),
    levelId: z.string().trim().min(1, "Select your level."),
    matricNumber: z
      .string()
      .trim()
      .transform((value) => value.replace(/\s+/g, "").toUpperCase())
      .pipe(
        z
          .string()
          .min(1, "Matric number is required.")
          .max(40, "Matric number must be 40 characters or fewer.")
          .regex(
            /^[A-Z0-9/_-]+$/,
            "Use only letters, numbers, slashes, underscores, or hyphens.",
          )
          .superRefine((value, context) => {
            const validation = validateMatricNumberPolicy(value);

            if (!validation.ok) {
              context.addIssue({ code: "custom", message: validation.message });
            }
          }),
      ),
    universityId: z.string().trim().min(1, "Select your university."),
  })
  .superRefine((value, context) => {
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.matricNumber)) {
      context.addIssue({
        code: "custom",
        message: "Enter your matric number, not an email address.",
        path: ["matricNumber"],
      });
    }
  });

export const accountSettingsSchema = z.object({
  email: z.email("Enter a valid email address."),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[1-9]\d{7,14}$|^$/, "Enter a valid phone number."),
  currentPassword: z.string().default(""),
  newPassword: z.string().default(""),
  confirmPassword: z.string().default(""),
}).superRefine((value, context) => {
  const wantsPasswordChange =
    value.currentPassword || value.newPassword || value.confirmPassword;

  if (!wantsPasswordChange) {
    return;
  }

  if (!value.currentPassword) {
    context.addIssue({
      code: "custom",
      message: "Enter your current password.",
      path: ["currentPassword"],
    });
  }

  if (value.newPassword.length < 8) {
    context.addIssue({
      code: "custom",
      message: "New password must be at least 8 characters.",
      path: ["newPassword"],
    });
  }

  if (value.newPassword !== value.confirmPassword) {
    context.addIssue({
      code: "custom",
      message: "New password and confirmation do not match.",
      path: ["confirmPassword"],
    });
  }
});

export const notificationPreferencesSchema = z.object({
  accountSecurity: z.boolean(),
  emailDigest: z.boolean(),
  feedPreference: z.enum(["recommended", "recent", "department"], {
    error: "Select a valid feed preference.",
  }),
  resourceUpdates: z.boolean(),
  themePreference: z.enum(["system", "light", "dark"], {
    error: "Select a valid theme preference.",
  }),
  toolReminders: z.boolean(),
});

export type PersonalProfileValues = z.infer<typeof personalProfileSchema>;
export type AcademicProfileValues = z.infer<typeof academicProfileSchema>;
export type AccountSettingsValues = z.infer<typeof accountSettingsSchema>;
export type NotificationPreferencesValues = z.infer<
  typeof notificationPreferencesSchema
>;

export type SettingsActionState<TField extends string = string> = {
  fieldErrors?: Partial<Record<TField | "profileImage", string>>;
  message: string;
  status: "idle" | "success" | "error";
};

export function validateProfileImageFile(file: {
  size: number;
  type?: string;
}) {
  if (file.size <= 0) {
    return null;
  }

  if (file.size > profileImageRules.maxSize) {
    return "Upload a profile image smaller than 5 MB.";
  }

  if (file.type && !profileImageRules.allowedTypes.includes(file.type)) {
    return "Upload a JPG, PNG, or WebP profile image.";
  }

  return null;
}

export function getJsonFormPayload(formData: FormData) {
  const value = formData.get("payload");

  if (typeof value !== "string" || !value) {
    return {};
  }

  try {
    const parsed = JSON.parse(value);

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    return parsed as Record<string, unknown>;
  } catch {
    return {};
  }
}
