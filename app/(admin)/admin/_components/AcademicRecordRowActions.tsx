"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { Check, X } from "lucide-react";

import { useToast } from "@/components/providers/toast-provider";
import { AdminConfirmModal } from "./AdminConfirmModal";
import { AdminRowActions } from "./AdminRowActions";
import {
  archiveCourse,
  archiveDepartment,
  archiveFaculty,
  updateCourse,
  updateDepartment,
  updateFaculty,
  type AcademicActionResult,
} from "./academic-record-actions";
import {
  archiveUniversity,
  updateUniversity,
  type CreateUniversityResult,
} from "../universities/actions";

type SelectOption = {
  id: string;
  label: string;
};

type ScopedSelectOption = SelectOption & {
  universityId: string;
};

type DepartmentOption = ScopedSelectOption & {
  facultyId: string;
};

type UniversityRecord = {
  city: string | null;
  description: string | null;
  id: string;
  isActive: boolean;
  name: string;
  ownership: string;
  shortName: string | null;
  state: string | null;
  type: string;
  website: string | null;
};

type FacultyRecord = {
  code: string;
  description: string | null;
  id: string;
  isActive: boolean;
  name: string;
  universityId: string;
};

type DepartmentRecord = {
  code: string;
  description: string | null;
  facultyId: string;
  id: string;
  isActive: boolean;
  name: string;
  universityId: string;
};

type CourseRecord = {
  code: string;
  creditUnits: number | null;
  departmentId: string | null;
  description: string | null;
  facultyId: string | null;
  id: string;
  isActive: boolean;
  levelId: string | null;
  semester: number | null;
  title: string;
  universityId: string;
};

function FieldShell({
  children,
  hint,
  label,
  required,
}: {
  children: ReactNode;
  hint?: string;
  label: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[11.5px] font-semibold text-slate-100">
        {label}
        {required ? <span className="ml-1 text-rose-400">*</span> : null}
      </label>
      {children}
      {hint ? (
        <p className="mt-1.5 text-[11px] leading-4 text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
}

function inputClassName(extra = "") {
  return `h-9 w-full rounded-[8px] border border-[#33415f] bg-[#0b1120]/62 px-3 text-[12.5px] text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-400/55 focus:ring-2 focus:ring-cyan-400/10 ${extra}`;
}

function textareaClassName() {
  return "min-h-[84px] w-full resize-none rounded-[8px] border border-[#33415f] bg-[#0b1120]/62 px-3 py-2.5 text-[12.5px] leading-5 text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-400/55 focus:ring-2 focus:ring-cyan-400/10";
}

function EditFormShell({
  children,
  description,
  isPending,
  onClose,
  onSubmit,
  title,
}: {
  children: ReactNode;
  description: string;
  isPending: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => void;
  title: string;
}) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#020617]/78 px-4 py-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="academic-edit-title"
    >
      <button
        type="button"
        aria-label="Close edit modal"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />

      <form
        action={onSubmit}
        className="relative flex max-h-[calc(100vh-1.5rem)] w-full max-w-[760px] flex-col overflow-hidden rounded-[15px] border border-[#425371] bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.16),transparent_24%),linear-gradient(180deg,#13213b_0%,#0a1224_100%)] shadow-[0_28px_90px_rgba(0,0,0,0.5)]"
      >
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-4 sm:px-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2
                id="academic-edit-title"
                className="text-[19px] font-semibold tracking-[-0.04em] text-slate-50"
              >
                {title}
              </h2>
              <p className="mt-0.5 text-[12px] leading-5 text-slate-400">
                {description}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-slate-400 transition hover:bg-white/[0.05] hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Close"
            >
              <X className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>

          <div className="mt-3.5 border-t border-[#263650]" />
          <div className="mt-4 grid gap-4 lg:grid-cols-2 lg:gap-x-6">
            {children}
          </div>
          <div className="mt-4 border-t border-[#263650]" />
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2.5 px-4 pb-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="inline-flex h-10 items-center justify-center rounded-[9px] border border-[#52617a] bg-transparent px-5 text-[12.5px] font-semibold text-slate-100 transition hover:border-cyan-400/35 hover:bg-white/[0.03] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-[9px] border border-indigo-400/30 bg-gradient-to-br from-indigo-500 to-violet-600 px-6 text-[12.5px] font-semibold text-white shadow-[0_16px_30px_rgba(79,70,229,0.25)] transition hover:from-indigo-400 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Check className="h-4 w-4" strokeWidth={2.3} />
            {isPending ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}

function formatLocation(city: string | null, state: string | null) {
  if (city && state && city !== state) {
    return `${city}, ${state}`;
  }

  return city ?? state ?? "";
}

function getResultError(result: AcademicActionResult | CreateUniversityResult) {
  return result.error ?? null;
}

export function UniversityRowActions({
  university,
}: {
  university: UniversityRecord;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function closeEditModal() {
    if (isPending) return;
    setEditOpen(false);
  }

  function submitUniversity(formData: FormData) {
    startTransition(async () => {
      const result = await updateUniversity(formData);
      const error = getResultError(result);

      if (error) {
        showToast({
          title: "University not updated",
          description: error,
          variant: "error",
        });
        return;
      }

      showToast({
        title: "University updated",
        description: "Academic options now use the latest university details.",
        variant: "success",
      });
      setEditOpen(false);
      router.refresh();
    });
  }

  function confirmArchive() {
    setArchiveOpen(false);

    startTransition(async () => {
      const result = await archiveUniversity(university.id);
      const error = getResultError(result);

      if (error) {
        showToast({
          title: "University not archived",
          description: error,
          variant: "error",
        });
        return;
      }

      showToast({
        title: "University archived",
        description: "Related faculties, departments, and courses were archived.",
        variant: "success",
      });
      router.refresh();
    });
  }

  return (
    <>
      <AdminRowActions
        ariaLabel={`Open actions for ${university.name}`}
        menuWidth="w-48"
        actions={[
          { label: "Edit university", onSelect: () => setEditOpen(true) },
          { label: "Manage faculties", href: "/admin/faculties" },
          {
            label: "Archive university",
            onSelect: () => setArchiveOpen(true),
            tone: "danger",
          },
        ]}
      />

      {editOpen ? (
        <EditFormShell
          title="Edit University"
          description="Update the institution details used by onboarding and academic filters."
          isPending={isPending}
          onClose={closeEditModal}
          onSubmit={submitUniversity}
        >
          <input type="hidden" name="universityId" value={university.id} />
          <FieldShell label="University Name" required>
            <input
              name="name"
              required
              defaultValue={university.name}
              className={inputClassName()}
            />
          </FieldShell>
          <FieldShell label="Short Name" required>
            <input
              name="shortName"
              required
              defaultValue={university.shortName ?? ""}
              className={inputClassName("uppercase")}
            />
          </FieldShell>
          <FieldShell label="Type" required>
            <select
              name="type"
              required
              defaultValue={university.type}
              className={inputClassName("appearance-none")}
            >
              <option value="UNIVERSITY">University</option>
              <option value="POLYTECHNIC">Polytechnic</option>
              <option value="COLLEGE_OF_EDUCATION">College of Education</option>
            </select>
          </FieldShell>
          <FieldShell label="Ownership" required>
            <select
              name="ownership"
              required
              defaultValue={university.ownership}
              className={inputClassName("appearance-none")}
            >
              <option value="FEDERAL">Federal</option>
              <option value="STATE">State</option>
              <option value="PRIVATE">Private</option>
            </select>
          </FieldShell>
          <FieldShell label="City / State" required>
            <input
              name="location"
              required
              defaultValue={formatLocation(university.city, university.state)}
              className={inputClassName()}
            />
          </FieldShell>
          <FieldShell label="Status" required>
            <select
              name="status"
              required
              defaultValue={university.isActive ? "active" : "inactive"}
              className={inputClassName("appearance-none")}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </FieldShell>
          <FieldShell label="Website">
            <input
              name="website"
              type="url"
              defaultValue={university.website ?? ""}
              className={inputClassName()}
            />
          </FieldShell>
          <div className="lg:col-span-2">
            <FieldShell label="Description">
              <textarea
                name="description"
                defaultValue={university.description ?? ""}
                className={textareaClassName()}
              />
            </FieldShell>
          </div>
        </EditFormShell>
      ) : null}

      <AdminConfirmModal
        open={archiveOpen}
        title="Archive university?"
        description="This hides the university and archives its faculties, departments, and courses from admin academic lists."
        confirmLabel={isPending ? "Archiving..." : "Archive University"}
        tone="danger"
        onClose={() => setArchiveOpen(false)}
        onConfirm={confirmArchive}
      />
    </>
  );
}

export function FacultyRowActions({
  faculty,
  institutions,
}: {
  faculty: FacultyRecord;
  institutions: SelectOption[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const institutionLabel =
    institutions.find((institution) => institution.id === faculty.universityId)
      ?.label ?? "Current university";

  function closeEditModal() {
    if (isPending) return;
    setEditOpen(false);
  }

  function submitFaculty(formData: FormData) {
    startTransition(async () => {
      const result = await updateFaculty(formData);
      const error = getResultError(result);

      if (error) {
        showToast({
          title: "Faculty not updated",
          description: error,
          variant: "error",
        });
        return;
      }

      showToast({
        title: "Faculty updated",
        description: "Departments and course filters now use the latest details.",
        variant: "success",
      });
      setEditOpen(false);
      router.refresh();
    });
  }

  function confirmArchive() {
    setArchiveOpen(false);

    startTransition(async () => {
      const result = await archiveFaculty(faculty.id);
      const error = getResultError(result);

      if (error) {
        showToast({
          title: "Faculty not archived",
          description: error,
          variant: "error",
        });
        return;
      }

      showToast({
        title: "Faculty archived",
        description: "Related departments and courses were archived.",
        variant: "success",
      });
      router.refresh();
    });
  }

  return (
    <>
      <AdminRowActions
        ariaLabel={`Open actions for ${faculty.name}`}
        menuWidth="w-48"
        actions={[
          { label: "View faculty", href: `/admin/faculties/${faculty.id}` },
          { label: "Edit faculty", onSelect: () => setEditOpen(true) },
          {
            label: "Manage departments",
            href: `/admin/departments?faculty=${faculty.id}`,
          },
          {
            label: "Archive faculty",
            onSelect: () => setArchiveOpen(true),
            tone: "danger",
          },
        ]}
      />

      {editOpen ? (
        <EditFormShell
          title="Edit Faculty"
          description="Update this faculty without moving its university."
          isPending={isPending}
          onClose={closeEditModal}
          onSubmit={submitFaculty}
        >
          <input type="hidden" name="facultyId" value={faculty.id} />
          <FieldShell label="University">
            <input readOnly value={institutionLabel} className={inputClassName()} />
          </FieldShell>
          <FieldShell label="Faculty Code" required>
            <input
              name="code"
              required
              defaultValue={faculty.code}
              className={inputClassName("uppercase")}
            />
          </FieldShell>
          <div className="lg:col-span-2">
            <FieldShell label="Faculty Name" required>
              <input
                name="name"
                required
                defaultValue={faculty.name}
                className={inputClassName()}
              />
            </FieldShell>
          </div>
          <FieldShell label="Status" required>
            <select
              name="status"
              required
              defaultValue={faculty.isActive ? "active" : "inactive"}
              className={inputClassName("appearance-none")}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </FieldShell>
          <div className="lg:col-span-2">
            <FieldShell label="Description">
              <textarea
                name="description"
                defaultValue={faculty.description ?? ""}
                className={textareaClassName()}
              />
            </FieldShell>
          </div>
        </EditFormShell>
      ) : null}

      <AdminConfirmModal
        open={archiveOpen}
        title="Archive faculty?"
        description="This hides the faculty and archives its departments and courses from academic lists."
        confirmLabel={isPending ? "Archiving..." : "Archive Faculty"}
        tone="danger"
        onClose={() => setArchiveOpen(false)}
        onConfirm={confirmArchive}
      />
    </>
  );
}

export function DepartmentRowActions({
  department,
  faculties,
}: {
  department: DepartmentRecord;
  faculties: ScopedSelectOption[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const facultyOptions = faculties.filter(
    (faculty) => faculty.universityId === department.universityId,
  );

  function closeEditModal() {
    if (isPending) return;
    setEditOpen(false);
  }

  function submitDepartment(formData: FormData) {
    startTransition(async () => {
      const result = await updateDepartment(formData);
      const error = getResultError(result);

      if (error) {
        showToast({
          title: "Department not updated",
          description: error,
          variant: "error",
        });
        return;
      }

      showToast({
        title: "Department updated",
        description: "Course ownership now reflects the latest department details.",
        variant: "success",
      });
      setEditOpen(false);
      router.refresh();
    });
  }

  function confirmArchive() {
    setArchiveOpen(false);

    startTransition(async () => {
      const result = await archiveDepartment(department.id);
      const error = getResultError(result);

      if (error) {
        showToast({
          title: "Department not archived",
          description: error,
          variant: "error",
        });
        return;
      }

      showToast({
        title: "Department archived",
        description: "Related courses were archived.",
        variant: "success",
      });
      router.refresh();
    });
  }

  return (
    <>
      <AdminRowActions
        ariaLabel={`Open actions for ${department.name}`}
        actions={[
          { label: "View department", href: `/admin/departments/${department.id}` },
          { label: "Edit department", onSelect: () => setEditOpen(true) },
          {
            label: "Manage courses",
            href: `/admin/courses?department=${department.id}`,
          },
          {
            label: "Archive department",
            onSelect: () => setArchiveOpen(true),
            tone: "danger",
          },
        ]}
      />

      {editOpen ? (
        <EditFormShell
          title="Edit Department"
          description="Update the department and keep it within the same university."
          isPending={isPending}
          onClose={closeEditModal}
          onSubmit={submitDepartment}
        >
          <input type="hidden" name="departmentId" value={department.id} />
          <FieldShell label="Faculty" required>
            <select
              name="facultyId"
              required
              defaultValue={department.facultyId}
              className={inputClassName("appearance-none")}
            >
              {facultyOptions.map((faculty) => (
                <option key={faculty.id} value={faculty.id}>
                  {faculty.label}
                </option>
              ))}
            </select>
          </FieldShell>
          <FieldShell label="Department Code" required>
            <input
              name="code"
              required
              defaultValue={department.code}
              className={inputClassName("uppercase")}
            />
          </FieldShell>
          <div className="lg:col-span-2">
            <FieldShell label="Department Name" required>
              <input
                name="name"
                required
                defaultValue={department.name}
                className={inputClassName()}
              />
            </FieldShell>
          </div>
          <FieldShell label="Status" required>
            <select
              name="status"
              required
              defaultValue={department.isActive ? "active" : "inactive"}
              className={inputClassName("appearance-none")}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </FieldShell>
          <div className="lg:col-span-2">
            <FieldShell label="Description">
              <textarea
                name="description"
                defaultValue={department.description ?? ""}
                className={textareaClassName()}
              />
            </FieldShell>
          </div>
        </EditFormShell>
      ) : null}

      <AdminConfirmModal
        open={archiveOpen}
        title="Archive department?"
        description="This hides the department and archives its courses from academic lists."
        confirmLabel={isPending ? "Archiving..." : "Archive Department"}
        tone="danger"
        onClose={() => setArchiveOpen(false)}
        onConfirm={confirmArchive}
      />
    </>
  );
}

export function CourseRowActions({
  course,
  departments,
  faculties,
  levels,
}: {
  course: CourseRecord;
  departments: DepartmentOption[];
  faculties: ScopedSelectOption[];
  levels: ScopedSelectOption[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const facultyOptions = faculties.filter(
    (faculty) => faculty.universityId === course.universityId,
  );
  const departmentOptions = departments.filter(
    (department) => department.universityId === course.universityId,
  );
  const levelOptions = levels.filter(
    (level) => level.universityId === course.universityId,
  );

  function closeEditModal() {
    if (isPending) return;
    setEditOpen(false);
  }

  function submitCourse(formData: FormData) {
    startTransition(async () => {
      const result = await updateCourse(formData);
      const error = getResultError(result);

      if (error) {
        showToast({
          title: "Course not updated",
          description: error,
          variant: "error",
        });
        return;
      }

      showToast({
        title: "Course updated",
        description: "Resources and enrollments now use the latest course details.",
        variant: "success",
      });
      setEditOpen(false);
      router.refresh();
    });
  }

  function confirmArchive() {
    setArchiveOpen(false);

    startTransition(async () => {
      const result = await archiveCourse(course.id);
      const error = getResultError(result);

      if (error) {
        showToast({
          title: "Course not archived",
          description: error,
          variant: "error",
        });
        return;
      }

      showToast({
        title: "Course archived",
        description: "The course is hidden from academic course lists.",
        variant: "success",
      });
      router.refresh();
    });
  }

  return (
    <>
      <AdminRowActions
        ariaLabel={`Open actions for ${course.title}`}
        menuWidth="w-40"
        actions={[
          { label: "View course", href: `/admin/courses/${course.id}` },
          { label: "Edit details", onSelect: () => setEditOpen(true) },
          {
            label: "Manage resources",
            href: `/admin/resources?course=${encodeURIComponent(course.code)}`,
          },
          {
            label: "Archive course",
            onSelect: () => setArchiveOpen(true),
            tone: "danger",
          },
        ]}
      />

      {editOpen ? (
        <EditFormShell
          title="Edit Course"
          description="Update course metadata without moving it to another university."
          isPending={isPending}
          onClose={closeEditModal}
          onSubmit={submitCourse}
        >
          <input type="hidden" name="courseId" value={course.id} />
          <FieldShell label="Course Code" required>
            <input
              name="code"
              required
              defaultValue={course.code}
              className={inputClassName("uppercase")}
            />
          </FieldShell>
          <FieldShell label="Course Title" required>
            <input
              name="title"
              required
              defaultValue={course.title}
              className={inputClassName()}
            />
          </FieldShell>
          <FieldShell label="Faculty">
            <select
              name="facultyId"
              defaultValue={course.facultyId ?? ""}
              className={inputClassName("appearance-none")}
            >
              <option value="">Unassigned faculty</option>
              {facultyOptions.map((faculty) => (
                <option key={faculty.id} value={faculty.id}>
                  {faculty.label}
                </option>
              ))}
            </select>
          </FieldShell>
          <FieldShell label="Department">
            <select
              name="departmentId"
              defaultValue={course.departmentId ?? ""}
              className={inputClassName("appearance-none")}
            >
              <option value="">Unassigned department</option>
              {departmentOptions.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.label}
                </option>
              ))}
            </select>
          </FieldShell>
          <FieldShell label="Academic Level">
            <select
              name="levelId"
              defaultValue={course.levelId ?? ""}
              className={inputClassName("appearance-none")}
            >
              <option value="">Unassigned level</option>
              {levelOptions.map((level) => (
                <option key={level.id} value={level.id}>
                  {level.label}
                </option>
              ))}
            </select>
          </FieldShell>
          <FieldShell label="Credit Units">
            <input
              name="creditUnits"
              type="number"
              min={0}
              max={30}
              defaultValue={course.creditUnits ?? ""}
              className={inputClassName()}
            />
          </FieldShell>
          <FieldShell label="Semester">
            <select
              name="semester"
              defaultValue={course.semester?.toString() ?? ""}
              className={inputClassName("appearance-none")}
            >
              <option value="">Unassigned</option>
              <option value="1">First Semester</option>
              <option value="2">Second Semester</option>
            </select>
          </FieldShell>
          <FieldShell label="Status" required>
            <select
              name="status"
              required
              defaultValue={course.isActive ? "active" : "inactive"}
              className={inputClassName("appearance-none")}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </FieldShell>
          <div className="lg:col-span-2">
            <FieldShell label="Description">
              <textarea
                name="description"
                defaultValue={course.description ?? ""}
                className={textareaClassName()}
              />
            </FieldShell>
          </div>
        </EditFormShell>
      ) : null}

      <AdminConfirmModal
        open={archiveOpen}
        title="Archive course?"
        description="This hides the course from academic course lists while keeping related historical records intact."
        confirmLabel={isPending ? "Archiving..." : "Archive Course"}
        tone="danger"
        onClose={() => setArchiveOpen(false)}
        onConfirm={confirmArchive}
      />
    </>
  );
}
