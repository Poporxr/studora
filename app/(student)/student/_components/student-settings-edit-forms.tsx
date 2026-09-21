"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Cropper, { type Area } from "react-easy-crop";
import {
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useFormStatus } from "react-dom";
import {
  AlertTriangle,
  Bell,
  Building2,
  Camera,
  Check,
  GraduationCap,
  IdCard,
  ImagePlus,
  Loader2,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { useToast } from "@/components/providers/toast-provider";
import {
  updateAcademicProfile,
  updateAccountSettings,
  updateNotificationPreferences,
  updatePersonalProfile,
} from "../settings/edit/actions";
import {
  type AcademicProfileValues,
  type AccountSettingsValues,
  type NotificationPreferencesValues,
  type PersonalProfileValues,
  type SettingsActionState,
  academicProfileSchema,
  accountSettingsSchema,
  notificationPreferencesSchema,
  personalProfileSchema,
  validateProfileImageFile,
} from "../settings/edit/schema";
import { DefaultImage } from "./default-image";
import { StudentBackButton } from "./student-back-button";

type FieldErrors<T extends string> = Partial<Record<T | "profileImage", string>>;

async function createCroppedImageFile({
  fileName,
  imageSrc,
  mimeType,
  pixelCrop,
}: {
  fileName: string;
  imageSrc: string;
  mimeType: string;
  pixelCrop: Area;
}) {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = document.createElement("img");
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error("Could not load selected image."));
    element.src = imageSrc;
  });
  const canvas = document.createElement("canvas");
  const size = Math.min(pixelCrop.width, pixelCrop.height);

  canvas.width = size;
  canvas.height = size;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Could not prepare the cropped image.");
  }

  context.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    size,
    size,
    0,
    0,
    size,
    size,
  );

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (value) => {
        if (value) resolve(value);
        else reject(new Error("Could not crop the selected image."));
      },
      mimeType || "image/jpeg",
      0.9,
    );
  });

  return new File([blob], fileName, {
    lastModified: Date.now(),
    type: blob.type || mimeType || "image/jpeg",
  });
}

type DepartmentOption = {
  id: string;
  name: string;
};

type FacultyOption = {
  departments: DepartmentOption[];
  id: string;
  name: string;
};

type LevelOption = {
  id: string;
  name: string;
};

type UniversityOption = {
  faculties: FacultyOption[];
  id: string;
  levels: LevelOption[];
  name: string;
};

const idleState: SettingsActionState = {
  message: "",
  status: "idle",
};

function getChangedPayload<T extends Record<string, unknown>>(
  currentValues: T,
  originalValues: T,
) {
  const payload: Partial<T> = {};

  for (const key of Object.keys(currentValues) as (keyof T)[]) {
    if (currentValues[key] !== originalValues[key]) {
      payload[key] = currentValues[key];
    }
  }

  return payload;
}

function getTouchedChangedPayload<T extends Record<string, unknown>>(
  currentValues: T,
  originalValues: T,
  touchedFields: Partial<Record<keyof T, boolean>>,
) {
  const payload: Partial<T> = {};

  for (const key of Object.keys(currentValues) as (keyof T)[]) {
    if (touchedFields[key] && currentValues[key] !== originalValues[key]) {
      payload[key] = currentValues[key];
    }
  }

  return payload;
}

function hasChanges(payload: Record<string, unknown>, extraChange = false) {
  return Object.keys(payload).length > 0 || extraChange;
}

function useActionToast(state: SettingsActionState) {
  const router = useRouter();
  const { showToast } = useToast();

  useEffect(() => {
    if (state.status === "idle") return;

    showToast({
      title: state.status === "success" ? "Settings saved" : "Settings not saved",
      description: state.message,
      variant: state.status === "success" ? "success" : "error",
    });

    if (state.status === "success") {
      router.refresh();
    }
  }, [router, showToast, state]);
}

function flattenZodErrors<T extends string>(
  error: { flatten: () => { fieldErrors: Record<string, string[] | undefined> } },
) {
  const fieldErrors: FieldErrors<T> = {};

  for (const [field, messages] of Object.entries(error.flatten().fieldErrors)) {
    const message = messages?.[0];

    if (message) {
      fieldErrors[field as T] = message;
    }
  }

  return fieldErrors;
}

function FieldLabel({
  children,
  htmlFor,
}: {
  children: React.ReactNode;
  htmlFor: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="text-[12px] font-semibold text-[var(--student-text)]"
    >
      {children}
    </label>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? (
    <p className="mt-2 text-[12px] leading-5 text-red-600">{message}</p>
  ) : null;
}

function FormCard({
  children,
  description,
  icon: Icon,
  title,
}: {
  children: React.ReactNode;
  description: string;
  icon: typeof UserRound;
  title: string;
}) {
  return (
    <section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)] sm:p-5">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
          <Icon className="h-5 w-5" strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <h2 className="text-[18px] font-semibold tracking-tight text-[var(--student-text)]">
            {title}
          </h2>
          <p className="mt-1 text-[13px] leading-5 text-[var(--student-text-muted)]">
            {description}
          </p>
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function SettingsBackLink() {
  const pathname = usePathname();
  if (pathname.startsWith("/student/settings")) return null;
  return (
    <StudentBackButton
      label="Go back to settings"
      className="inline-flex h-9 items-center gap-2 rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] px-3 text-[12px] font-semibold text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
    />
  );
}

function TextField({
  error,
  icon: Icon,
  label,
  name,
  onChange,
  placeholder,
  readOnly,
  type = "text",
  value,
}: {
  error?: string;
  icon: typeof UserRound;
  label: string;
  name: string;
  onChange: (value: string) => void;
  placeholder: string;
  readOnly?: boolean;
  type?: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <div
        className={`mt-2 flex h-11 items-center gap-3 rounded-lg border bg-[var(--student-surface)] px-3 shadow-[var(--student-shadow)] transition focus-within:border-[var(--student-accent-border)] ${
          error ? "border-red-300" : "border-[var(--student-border)]"
        }`}
      >
        <Icon className="h-4 w-4 shrink-0 text-[var(--student-text-soft)]" />
        <input
          id={name}
          name={name}
          type={type}
          readOnly={readOnly}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          className="min-w-0 flex-1 bg-transparent text-[14px] font-medium text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)] read-only:text-[var(--student-text-muted)]"
        />
      </div>
      <FieldError message={error} />
    </div>
  );
}

function SaveButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[var(--student-accent)] px-4 text-[13px] font-semibold text-white shadow-[0_10px_22px_rgba(29,155,240,0.22)] transition hover:bg-[var(--student-accent-strong)] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
      ) : (
        <Save className="h-4 w-4" strokeWidth={2} />
      )}
      {pending ? "Saving" : "Save"}
    </button>
  );
}

export function PersonalProfileForm({
  initialValues,
}: {
  initialValues: PersonalProfileValues & {
    imageUrl: string;
    initials: string;
  };
}) {
  const [state, formAction] = useActionState(updatePersonalProfile, idleState);
  const originalValues = useMemo(
    () => ({
      bio: initialValues.bio,
      firstName: initialValues.firstName,
      lastName: initialValues.lastName,
      username: initialValues.username,
    }),
    [initialValues],
  );
  const [values, setValues] = useState(originalValues);
  const [errors, setErrors] = useState<FieldErrors<keyof PersonalProfileValues & string>>({});
  const [touchedFields, setTouchedFields] = useState<
    Partial<Record<keyof PersonalProfileValues, boolean>>
  >({});
  const [submitted, setSubmitted] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [previewUrl, setPreviewUrl] = useState(initialValues.imageUrl);
  const [cropPreviewUrl, setCropPreviewUrl] = useState<string | null>(null);
  const [selectedImageName, setSelectedImageName] = useState("profile-image.jpg");
  const [selectedImageType, setSelectedImageType] = useState("image/jpeg");
  const payloadRef = useRef<HTMLInputElement>(null);
  const profileImageInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);
  const cropObjectUrlRef = useRef<string | null>(null);
  const changedPayload = getTouchedChangedPayload(
    values,
    originalValues,
    touchedFields,
  );
  const isDirty = hasChanges(changedPayload, Boolean(imageFile));

  useActionToast(state);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      if (cropObjectUrlRef.current) URL.revokeObjectURL(cropObjectUrlRef.current);
    };
  }, []);

  function updateField(field: keyof PersonalProfileValues, value: string) {
    setTouchedFields((current) => ({ ...current, [field]: true }));
    setValues((current) => ({ ...current, [field]: value }));
  }

  function setPreviewObjectUrl(file: File) {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    const objectUrl = URL.createObjectURL(file);
    objectUrlRef.current = objectUrl;
    setPreviewUrl(objectUrl);
  }

  function clearCommittedImageSelection() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    setImageFile(null);
    setPreviewUrl(initialValues.imageUrl);

    if (profileImageInputRef.current) {
      profileImageInputRef.current.value = "";
    }
  }

  function clearCropSelection() {
    if (cropObjectUrlRef.current) {
      URL.revokeObjectURL(cropObjectUrlRef.current);
      cropObjectUrlRef.current = null;
    }

    setPendingCropFile(null);
    setCropPreviewUrl(null);
    setCropDialogOpen(false);
    setCroppedAreaPixels(null);

    if (profileImageInputRef.current) {
      if (imageFile) {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(imageFile);
        profileImageInputRef.current.files = dataTransfer.files;
      } else {
        profileImageInputRef.current.value = "";
      }
    }
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;

    if (cropObjectUrlRef.current) {
      URL.revokeObjectURL(cropObjectUrlRef.current);
      cropObjectUrlRef.current = null;
    }

    if (!file) {
      clearCropSelection();
      clearCommittedImageSelection();
      setErrors((current) => {
        const next = { ...current };
        delete next.profileImage;
        return next;
      });
      return;
    }

    const imageError = validateProfileImageFile(file);

    if (imageError) {
      setPendingCropFile(null);
      setCropPreviewUrl(null);
      setCropDialogOpen(false);
      setCroppedAreaPixels(null);
      setErrors((current) => ({ ...current, profileImage: imageError }));

      if (profileImageInputRef.current) {
        if (imageFile) {
          const dataTransfer = new DataTransfer();
          dataTransfer.items.add(imageFile);
          profileImageInputRef.current.files = dataTransfer.files;
        } else {
          profileImageInputRef.current.value = "";
        }
      }

      return;
    }

    const objectUrl = URL.createObjectURL(file);

    cropObjectUrlRef.current = objectUrl;
    setPendingCropFile(file);
    setSelectedImageName(file.name || "profile-image.jpg");
    setSelectedImageType(file.type || "image/jpeg");
    setCropPreviewUrl(objectUrl);
    setCrop({ x: 0, y: 0 });
    setCroppedAreaPixels(null);
    setCropDialogOpen(true);
    setErrors((current) => ({ ...current, profileImage: undefined }));
  }

  async function applyImageCrop() {
    if (!cropPreviewUrl || !pendingCropFile || !croppedAreaPixels) return;

    try {
      const croppedFile = await createCroppedImageFile({
        fileName: selectedImageName,
        imageSrc: cropPreviewUrl,
        mimeType: selectedImageType,
        pixelCrop: croppedAreaPixels,
      });
      const imageError = validateProfileImageFile(croppedFile);

      if (imageError) {
        setErrors((current) => ({ ...current, profileImage: imageError }));
        return;
      }

      setImageFile(croppedFile);
      setPreviewObjectUrl(croppedFile);
      clearCropSelection();

      if (profileImageInputRef.current) {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(croppedFile);
        profileImageInputRef.current.files = dataTransfer.files;
      }
    } catch (error) {
      setErrors((current) => ({
        ...current,
        profileImage:
          error instanceof Error ? error.message : "Could not crop the selected image.",
      }));
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    setSubmitted(true);
    const parsed = personalProfileSchema.safeParse(values);
    const nextErrors = parsed.success
      ? {}
      : flattenZodErrors<keyof PersonalProfileValues & string>(parsed.error);

    if (imageFile) {
      const imageError = validateProfileImageFile(imageFile);
      if (imageError) nextErrors.profileImage = imageError;
    }

    setErrors(nextErrors);

    if (!parsed.success || Object.keys(nextErrors).length > 0) {
      event.preventDefault();
      return;
    }

    const payload = getTouchedChangedPayload(
      parsed.data,
      originalValues,
      touchedFields,
    );

    if (!hasChanges(payload, Boolean(imageFile))) {
      event.preventDefault();
      return;
    }

    if (payloadRef.current) {
      payloadRef.current.value = JSON.stringify(payload);
    }
  }

  const displayedErrors = submitted ? { ...state.fieldErrors, ...errors } : errors;

  return (
    <form action={formAction} onSubmit={handleSubmit} className="space-y-5">
      <Link href="/student/profile" className="inline-flex min-h-11 items-center text-sm font-semibold">Back to profile</Link>
      <input ref={payloadRef} type="hidden" name="payload" />
      <FormCard
        icon={UserRound}
        title="Edit profile"
        description="Update your profile identity. These details appear on resource and contributor pages."
      >
        <div className="flex flex-col gap-5 sm:flex-row">
          <div className="relative h-24 w-24 shrink-0">
            {previewUrl ? (
              <Image
                src={previewUrl}
                alt="Student profile image"
                width={96}
                height={96}
                className="h-24 w-24 rounded-full border border-[var(--student-border)] object-cover"
                unoptimized
              />
            ) : (
              <DefaultImage
                alt="Student profile image"
                variant="avatar"
                initials={initialValues.initials}
                tone="violet"
                className="h-24 w-24 rounded-full border border-[var(--student-border)]"
              />
            )}
            <label className="absolute -bottom-1 -right-1 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-accent)] shadow-[var(--student-shadow)] transition hover:bg-[var(--student-surface-alt)]">
              <Camera className="h-4 w-4" strokeWidth={2} />
              <input
                ref={profileImageInputRef}
                type="file"
                name="profileImage"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={handleImageChange}
              />
            </label>
          </div>
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--student-text-muted)]">
              <ImagePlus className="h-3.5 w-3.5" />
              Profile Photo
            </span>
            <FieldError message={displayedErrors.profileImage} />
          </div>
        </div>

        {cropDialogOpen && cropPreviewUrl ? (
          <div className="fixed inset-0 z-[110] flex items-end justify-center bg-black/70 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+5.75rem)] pt-4 backdrop-blur-sm sm:items-center sm:p-6 md:p-8">
            <div className="max-h-[calc(100dvh-7rem)] w-full max-w-[520px] overflow-y-auto rounded-3xl border border-[var(--student-border)] bg-[var(--student-shell-strong)] p-4 shadow-2xl sm:max-h-[calc(100dvh-3rem)] sm:p-5 md:max-w-[560px]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-[15px] font-extrabold text-[var(--student-text)]">
                    Edit profile photo
                  </h3>
                  <p className="mt-1 text-[12px] text-[var(--student-text-muted)]">
                    Pinch or drag to frame your avatar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearCropSelection}
                  className="rounded-full px-3 py-1.5 text-[12px] font-bold text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
                >
                  Cancel
                </button>
              </div>

              <div className="relative mt-4 h-[min(58dvh,320px)] min-h-[220px] overflow-hidden rounded-2xl bg-black sm:h-[320px] md:h-[360px]">
                <Cropper
                  image={cropPreviewUrl}
                  crop={crop}
                  zoom={1}
                  aspect={1}
                  cropShape="round"
                  showGrid={false}
                  onCropChange={setCrop}
                  onCropComplete={(_, pixels) => setCroppedAreaPixels(pixels)}
                />
              </div>

              <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={clearCropSelection}
                  className="inline-flex h-10 items-center justify-center rounded-full border border-[var(--student-border)] px-4 text-[12px] font-bold text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void applyImageCrop()}
                  className="inline-flex h-10 items-center justify-center rounded-full bg-[var(--student-accent)] px-4 text-[12px] font-extrabold text-white transition hover:bg-[var(--student-accent-strong)]"
                >
                  Use crop
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <TextField
            name="firstName"
            label="First name"
            placeholder="Enter first name"
            value={values.firstName}
            onChange={(value) => updateField("firstName", value)}
            icon={UserRound}
            error={displayedErrors.firstName}
          />
          <TextField
            name="lastName"
            label="Last name"
            placeholder="Enter last name"
            value={values.lastName}
            onChange={(value) => updateField("lastName", value)}
            icon={UserRound}
            error={displayedErrors.lastName}
          />
          <div className="sm:col-span-2">
            <TextField
              name="username"
              label="Username"
              placeholder="username"
              value={values.username}
              onChange={(value) => updateField("username", value)}
              icon={UserRound}
              error={displayedErrors.username}
            />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel htmlFor="bio">Bio</FieldLabel>
            <textarea
              id="bio"
              name="bio"
              value={values.bio}
              maxLength={300}
              placeholder="Short note about your department, study interests, or resource focus."
              onChange={(event) => updateField("bio", event.target.value)}
              className={`mt-2 min-h-24 w-full resize-none rounded-lg border bg-[var(--student-surface)] px-3 py-3 text-[14px] font-medium leading-6 text-[var(--student-text)] shadow-[var(--student-shadow)] outline-none transition placeholder:text-[var(--student-text-soft)] focus:border-[var(--student-accent-border)] ${
                displayedErrors.bio
                  ? "border-red-300"
                  : "border-[var(--student-border)]"
              }`}
            />
            <div className="mt-1 flex items-start justify-between gap-3">
              <FieldError message={displayedErrors.bio} />
              <span className="ml-auto text-[12px] text-[var(--student-text-soft)]">
                {values.bio.length}/300
              </span>
            </div>
          </div>
        </div>
      </FormCard>

      <div className="flex justify-end">
        <SaveButton disabled={!isDirty} />
      </div>
    </form>
  );
}

export function AcademicProfileForm({
  initialValues,
  matricLockedUntil,
  universities,
}: {
  initialValues: AcademicProfileValues;
  matricLockedUntil: string | null;
  universities: UniversityOption[];
}) {
  const [state, formAction] = useActionState(updateAcademicProfile, idleState);
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<FieldErrors<keyof AcademicProfileValues & string>>({});
  const [showConfirm, setShowConfirm] = useState(false);
  const pendingFormRef = useRef<HTMLFormElement | null>(null);
  const payloadRef = useRef<HTMLInputElement>(null);
  const changedPayload = getChangedPayload(values, initialValues);
  const sensitiveChanged = Boolean(
    changedPayload.universityId ||
      changedPayload.facultyId ||
      changedPayload.departmentId,
  );
  const isDirty = hasChanges(changedPayload);
  const selectedUniversity = universities.find(
    (university) => university.id === values.universityId,
  );
  const faculties = selectedUniversity?.faculties ?? [];
  const levels = selectedUniversity?.levels ?? [];
  const selectedFaculty = faculties.find((faculty) => faculty.id === values.facultyId);
  const departments = selectedFaculty?.departments ?? [];

  useActionToast(state);

  function updateField(field: keyof AcademicProfileValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function validate() {
    const parsed = academicProfileSchema.safeParse(values);
    const nextErrors = parsed.success
      ? {}
      : flattenZodErrors<keyof AcademicProfileValues & string>(parsed.error);

    if (!selectedUniversity) nextErrors.universityId = "Select a valid university.";
    if (values.facultyId && !selectedFaculty) {
      nextErrors.facultyId = "Select a faculty in this university.";
    }
    if (values.departmentId && !departments.some((dept) => dept.id === values.departmentId)) {
      nextErrors.departmentId = "Select a department in this faculty.";
    }
    if (values.levelId && !levels.some((level) => level.id === values.levelId)) {
      nextErrors.levelId = "Select a level in this university.";
    }

    setErrors(nextErrors);

    return { parsed, nextErrors };
  }

  function preparePayload(parsedValues: AcademicProfileValues) {
    const payload = getChangedPayload(parsedValues, initialValues);

    if (payloadRef.current) {
      payloadRef.current.value = JSON.stringify(payload);
    }

    return payload;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const { parsed, nextErrors } = validate();

    if (!parsed.success || Object.keys(nextErrors).length > 0) {
      event.preventDefault();
      return;
    }

    const payload = preparePayload(parsed.data);

    if (!hasChanges(payload)) {
      event.preventDefault();
      return;
    }

    if (sensitiveChanged && !showConfirm) {
      event.preventDefault();
      pendingFormRef.current = event.currentTarget;
      setShowConfirm(true);
    }
  }

  function confirmSensitiveSave() {
    setShowConfirm(false);
    requestAnimationFrame(() => {
      pendingFormRef.current?.requestSubmit();
      pendingFormRef.current = null;
    });
  }

  return (
    <>
      <form action={formAction} onSubmit={handleSubmit} className="space-y-5">
        <SettingsBackLink />
        <input ref={payloadRef} type="hidden" name="payload" />
        <FormCard
          icon={GraduationCap}
          title="Academic Profile"
          description="Academic details tune courses, resource feeds, and recommendations."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              error={errors.universityId ?? state.fieldErrors?.universityId}
              icon={Building2}
              label="University"
              name="universityId"
              value={values.universityId}
              onChange={(value) => {
                const university = universities.find((item) => item.id === value);
                const faculty = university?.faculties[0];
                updateField("universityId", value);
                setValues((current) => ({
                  ...current,
                  departmentId: faculty?.departments[0]?.id ?? "",
                  facultyId: faculty?.id ?? "",
                  levelId: university?.levels[0]?.id ?? "",
                  universityId: value,
                }));
              }}
              options={universities.map((university) => ({
                label: university.name,
                value: university.id,
              }))}
            />
            <SelectField
              error={errors.levelId ?? state.fieldErrors?.levelId}
              icon={GraduationCap}
              label="Level"
              name="levelId"
              value={values.levelId}
              onChange={(value) => updateField("levelId", value)}
              options={levels.map((level) => ({ label: level.name, value: level.id }))}
            />
            <SelectField
              error={errors.facultyId ?? state.fieldErrors?.facultyId}
              icon={Building2}
              label="Faculty"
              name="facultyId"
              value={values.facultyId}
              onChange={(value) => {
                const faculty = faculties.find((item) => item.id === value);
                setValues((current) => ({
                  ...current,
                  departmentId: faculty?.departments[0]?.id ?? "",
                  facultyId: value,
                }));
              }}
              options={faculties.map((faculty) => ({
                label: faculty.name,
                value: faculty.id,
              }))}
            />
            <SelectField
              error={errors.departmentId ?? state.fieldErrors?.departmentId}
              icon={Building2}
              label="Department"
              name="departmentId"
              value={values.departmentId}
              onChange={(value) => updateField("departmentId", value)}
              options={departments.map((department) => ({
                label: department.name,
                value: department.id,
              }))}
            />
            <TextField
              name="matricNumber"
              label="Matric number"
              placeholder="Enter matric number"
              value={values.matricNumber}
              onChange={(value) => updateField("matricNumber", value)}
              icon={IdCard}
              readOnly={Boolean(matricLockedUntil)}
              error={errors.matricNumber ?? state.fieldErrors?.matricNumber}
            />
            <TextField
              name="admissionYear"
              label="Admission year"
              placeholder="2024"
              value={values.admissionYear}
              onChange={(value) => updateField("admissionYear", value)}
              icon={GraduationCap}
              error={errors.admissionYear ?? state.fieldErrors?.admissionYear}
            />
          </div>
          {matricLockedUntil ? (
            <p className="mt-4 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2 text-[12px] text-[var(--student-text-muted)]">
              Matric number can be changed again on{" "}
              {new Intl.DateTimeFormat("en-US", {
                day: "numeric",
                month: "short",
                year: "numeric",
              }).format(new Date(matricLockedUntil))}
              .
            </p>
          ) : null}
        </FormCard>
        <div className="flex justify-end">
          <SaveButton disabled={!isDirty} />
        </div>
      </form>

      {showConfirm ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 px-4">
          <section className="w-full max-w-md rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-2xl">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-amber-500/10 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-[18px] font-semibold text-[var(--student-text)]">
              Confirm academic changes
            </h2>
            <p className="mt-2 text-[13px] leading-6 text-[var(--student-text-muted)]">
              Changing your university, faculty, or department may update your
              courses, feed, and recommendations. Clipped resources and bookmarks
              will not be deleted.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="inline-flex h-10 items-center rounded-full border border-[var(--student-border)] px-4 text-[13px] font-semibold text-[var(--student-text)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmSensitiveSave}
                className="inline-flex h-10 items-center rounded-full bg-[var(--student-accent)] px-4 text-[13px] font-semibold text-white"
              >
                Confirm save
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </>
  );
}

function SelectField({
  error,
  icon: Icon,
  label,
  name,
  onChange,
  options,
  value,
}: {
  error?: string;
  icon: typeof Building2;
  label: string;
  name: string;
  onChange: (value: string) => void;
  options: { label: string; value: string }[];
  value: string;
}) {
  return (
    <div>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <div
        className={`mt-2 flex h-11 items-center gap-3 rounded-lg border bg-[var(--student-surface)] px-3 shadow-[var(--student-shadow)] focus-within:border-[var(--student-accent-border)] ${
          error ? "border-red-300" : "border-[var(--student-border)]"
        }`}
      >
        <Icon className="h-4 w-4 shrink-0 text-[var(--student-text-soft)]" />
        <select
          id={name}
          name={name}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 bg-transparent text-[14px] font-medium text-[var(--student-text)] outline-none"
        >
          <option value="">Select {label.toLowerCase()}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <FieldError message={error} />
    </div>
  );
}

export function AccountSecurityForm({
  initialValues,
}: {
  initialValues: AccountSettingsValues & {
    connectedProviders: string[];
    emailVerified: boolean;
    lastSignInAt: string | null;
    passwordEnabled: boolean;
    phoneVerified: boolean;
  };
}) {
  const [state, formAction] = useActionState(updateAccountSettings, idleState);
  const [values, setValues] = useState<AccountSettingsValues>({
    email: initialValues.email,
    phone: initialValues.phone,
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<FieldErrors<keyof AccountSettingsValues & string>>({});
  const payloadRef = useRef<HTMLInputElement>(null);
  const comparableInitialValues: AccountSettingsValues = {
    email: initialValues.email,
    phone: initialValues.phone,
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  };
  const changedPayload = getChangedPayload(values, comparableInitialValues);

  useActionToast(state);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const parsed = accountSettingsSchema.safeParse(values);
    const nextErrors = parsed.success
      ? {}
      : flattenZodErrors<keyof AccountSettingsValues & string>(parsed.error);

    setErrors(nextErrors);

    if (!parsed.success || Object.keys(nextErrors).length > 0) {
      event.preventDefault();
      return;
    }

    const payload = getChangedPayload(parsed.data, comparableInitialValues);

    if (!hasChanges(payload)) {
      event.preventDefault();
      return;
    }

    if (payloadRef.current) {
      payloadRef.current.value = JSON.stringify(payload);
    }
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} className="space-y-5">
      <SettingsBackLink />
      <input ref={payloadRef} type="hidden" name="payload" />
      <FormCard
        icon={ShieldCheck}
        title="Account & Security"
        description="Update email, phone, and password through Clerk. Successful changes are synced back to Studora."
      >
        <div className="grid gap-4">
          <TextField
            name="email"
            label="Email"
            placeholder="Email"
            value={values.email}
            onChange={(value) =>
              setValues((current) => ({ ...current, email: value }))
            }
            icon={Mail}
            type="email"
            error={errors.email ?? state.fieldErrors?.email}
          />
          <TextField
            name="phone"
            label="Phone number"
            placeholder="+2348012345678"
            value={values.phone}
            onChange={(value) =>
              setValues((current) => ({ ...current, phone: value }))
            }
            icon={Phone}
            type="tel"
            error={errors.phone ?? state.fieldErrors?.phone}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <InfoTile
              label="Email status"
              value={initialValues.emailVerified ? "Verified" : "Not verified"}
            />
            <InfoTile
              label="Phone status"
              value={
                values.phone
                  ? initialValues.phoneVerified
                    ? "Verified"
                    : "Not verified"
                  : "No phone number"
              }
            />
            <InfoTile
              label="Last sign in"
              value={
                initialValues.lastSignInAt
                  ? new Intl.DateTimeFormat("en-US", {
                      dateStyle: "medium",
                    }).format(new Date(initialValues.lastSignInAt))
                  : "Not available"
              }
            />
            <InfoTile
              label="Connected providers"
              value={
                initialValues.connectedProviders.length
                  ? initialValues.connectedProviders.join(", ")
                  : "Password only"
              }
            />
            <InfoTile
              label="Password"
              value={initialValues.passwordEnabled ? "Enabled" : "Not enabled"}
            />
          </div>
          <div className="rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-4 py-4">
            <h3 className="text-[14px] font-semibold text-[var(--student-text)]">
              Change password
            </h3>
            <div className="mt-4 grid gap-4">
              <TextField
                name="currentPassword"
                label="Current password"
                placeholder="Enter current password"
                value={values.currentPassword}
                onChange={(value) =>
                  setValues((current) => ({
                    ...current,
                    currentPassword: value,
                  }))
                }
                icon={ShieldCheck}
                type="password"
                error={errors.currentPassword ?? state.fieldErrors?.currentPassword}
              />
              <TextField
                name="newPassword"
                label="New password"
                placeholder="Enter new password"
                value={values.newPassword}
                onChange={(value) =>
                  setValues((current) => ({ ...current, newPassword: value }))
                }
                icon={ShieldCheck}
                type="password"
                error={errors.newPassword ?? state.fieldErrors?.newPassword}
              />
              <TextField
                name="confirmPassword"
                label="Confirm new password"
                placeholder="Re-enter new password"
                value={values.confirmPassword}
                onChange={(value) =>
                  setValues((current) => ({
                    ...current,
                    confirmPassword: value,
                  }))
                }
                icon={ShieldCheck}
                type="password"
                error={
                  errors.confirmPassword ?? state.fieldErrors?.confirmPassword
                }
              />
            </div>
          </div>
        </div>
      </FormCard>
      <div className="flex justify-end">
        <SaveButton disabled={!hasChanges(changedPayload)} />
      </div>
    </form>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4">
      <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--student-text-soft)]">
        {label}
      </p>
      <p className="mt-1 text-[14px] font-semibold text-[var(--student-text)]">
        {value}
      </p>
    </div>
  );
}

export function NotificationPreferencesForm({
  initialValues,
}: {
  initialValues: NotificationPreferencesValues;
}) {
  const [state, formAction] = useActionState(
    updateNotificationPreferences,
    idleState,
  );
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<FieldErrors<keyof NotificationPreferencesValues & string>>({});
  const payloadRef = useRef<HTMLInputElement>(null);
  const changedPayload = getChangedPayload(values, initialValues);

  useActionToast(state);

  function updateField(
    field: keyof NotificationPreferencesValues,
    value: boolean | string,
  ) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const parsed = notificationPreferencesSchema.safeParse(values);
    const nextErrors = parsed.success
      ? {}
      : flattenZodErrors<keyof NotificationPreferencesValues & string>(
          parsed.error,
        );

    setErrors(nextErrors);

    if (!parsed.success || Object.keys(nextErrors).length > 0) {
      event.preventDefault();
      return;
    }

    const payload = getChangedPayload(parsed.data, initialValues);

    if (!hasChanges(payload)) {
      event.preventDefault();
      return;
    }

    if (payloadRef.current) {
      payloadRef.current.value = JSON.stringify(payload);
    }
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} className="space-y-5">
      <SettingsBackLink />
      <input ref={payloadRef} type="hidden" name="payload" />
      <FormCard
        icon={Bell}
        title="Preferences / Notifications"
        description="Choose notification, email, theme, and feed preferences."
      >
        <div className="space-y-3">
          <ToggleRow
            label="Resource updates"
            checked={values.resourceUpdates}
            onChange={(checked) => updateField("resourceUpdates", checked)}
          />
          <ToggleRow
            label="Tool reminders"
            checked={values.toolReminders}
            onChange={(checked) => updateField("toolReminders", checked)}
          />
          <ToggleRow
            label="Account security"
            checked={values.accountSecurity}
            onChange={(checked) => updateField("accountSecurity", checked)}
          />
          <ToggleRow
            label="Email digest"
            checked={values.emailDigest}
            onChange={(checked) => updateField("emailDigest", checked)}
          />
          <SelectField
            error={errors.themePreference ?? state.fieldErrors?.themePreference}
            icon={Check}
            label="Theme preference"
            name="themePreference"
            value={values.themePreference}
            onChange={(value) => updateField("themePreference", value)}
            options={[
              { label: "System", value: "system" },
              { label: "Light", value: "light" },
              { label: "Dark", value: "dark" },
            ]}
          />
          <SelectField
            error={errors.feedPreference ?? state.fieldErrors?.feedPreference}
            icon={Check}
            label="Feed preference"
            name="feedPreference"
            value={values.feedPreference}
            onChange={(value) => updateField("feedPreference", value)}
            options={[
              { label: "Recommended", value: "recommended" },
              { label: "Recent", value: "recent" },
              { label: "Department", value: "department" },
            ]}
          />
        </div>
      </FormCard>
      <div className="flex justify-end">
        <SaveButton disabled={!hasChanges(changedPayload)} />
      </div>
    </form>
  );
}

function ToggleRow({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-4 rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4">
      <span className="text-[14px] font-medium text-[var(--student-text)]">
        {label}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-5 w-5 accent-[var(--student-accent)]"
      />
    </label>
  );
}
