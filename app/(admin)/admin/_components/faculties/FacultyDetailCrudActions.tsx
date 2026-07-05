"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import {
  Archive,
  Check,
  Eye,
  PenLine,
  Plus,
  X,
} from "lucide-react";

import { useToast } from "@/components/providers/toast-provider";
import { AdminConfirmModal } from "../AdminConfirmModal";
import {
  archiveFaculty,
  createDepartment,
  updateFaculty,
} from "../academic-record-actions";

export type FacultyDetailCrudRecord = {
  code: string;
  description: string | null;
  id: string;
  isActive: boolean;
  name: string;
};

type FacultyDetailCrudActionsProps = {
  faculty: FacultyDetailCrudRecord;
};

type FacultyActionLayout = "toolbar" | "grid";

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

function ModalShell({
  children,
  description,
  isPending,
  onClose,
  onSubmit,
  submitLabel,
  title,
}: {
  children: ReactNode;
  description: string;
  isPending: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => void;
  submitLabel: string;
  title: string;
}) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#020617]/78 px-4 py-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="faculty-crud-title"
    >
      <button
        type="button"
        aria-label="Close modal"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />

      <form
        action={onSubmit}
        className="relative flex max-h-[calc(100vh-1.5rem)] w-full max-w-[720px] flex-col overflow-hidden rounded-[15px] border border-[#425371] bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.16),transparent_24%),linear-gradient(180deg,#13213b_0%,#0a1224_100%)] shadow-[0_28px_90px_rgba(0,0,0,0.5)]"
      >
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-4 sm:px-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2
                id="faculty-crud-title"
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
            {isPending ? "Saving..." : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

function ActionCard({
  icon: Icon,
  iconBg,
  label,
  onClick,
}: {
  icon: typeof PenLine;
  iconBg: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[112px] w-full flex-col items-center justify-center gap-2 rounded-[12px] border border-[#1f2942] bg-[#111935] px-3 py-4 text-center transition hover:border-[#384979] hover:bg-[#131d3d]"
    >
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-[10px] border ${iconBg}`}
      >
        <Icon size={15} strokeWidth={2} />
      </span>
      <span className="max-w-[10rem] text-[11px] font-medium leading-[1.35] text-slate-400">
        {label}
      </span>
    </button>
  );
}

function FacultyCrudActions({
  faculty,
  layout,
}: FacultyDetailCrudActionsProps & { layout: FacultyActionLayout }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [createDepartmentOpen, setCreateDepartmentOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function closeEditModal() {
    if (isPending) return;
    setEditOpen(false);
  }

  function closeCreateDepartmentModal() {
    if (isPending) return;
    setCreateDepartmentOpen(false);
  }

  function submitFaculty(formData: FormData) {
    startTransition(async () => {
      const result = await updateFaculty(formData);

      if (result.error) {
        showToast({
          title: "Faculty not updated",
          description: result.error,
          variant: "error",
        });
        return;
      }

      showToast({
        title: "Faculty updated",
        description: "The faculty detail page now reflects the latest data.",
        variant: "success",
      });
      setEditOpen(false);
      router.refresh();
    });
  }

  function submitDepartment(formData: FormData) {
    startTransition(async () => {
      const result = await createDepartment(formData);

      if (result.error) {
        showToast({
          title: "Department not created",
          description: result.error,
          variant: "error",
        });
        return;
      }

      showToast({
        title: "Department created",
        description: "The department is now mapped to this faculty.",
        variant: "success",
      });
      setCreateDepartmentOpen(false);
      router.refresh();
    });
  }

  function confirmArchive() {
    setArchiveOpen(false);

    startTransition(async () => {
      const result = await archiveFaculty(faculty.id);

      if (result.error) {
        showToast({
          title: "Faculty not archived",
          description: result.error,
          variant: "error",
        });
        return;
      }

      showToast({
        title: "Faculty archived",
        description: "Related departments and courses were archived.",
        variant: "success",
      });
      router.push("/admin/faculties");
      router.refresh();
    });
  }

  return (
    <>
      {layout === "toolbar" ? (
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/admin/departments?faculty=${faculty.id}`}
            className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]"
          >
            <Eye size={14} />
            View Departments
          </Link>
          <button
            type="button"
            onClick={() => setCreateDepartmentOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600"
          >
            <Plus size={14} />
            Add Department
          </button>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]"
          >
            <PenLine size={14} />
            Edit Faculty
          </button>
          <button
            type="button"
            onClick={() => setArchiveOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[11px] border border-rose-500/20 bg-rose-500/10 text-rose-300 transition hover:border-rose-400/35 hover:bg-rose-500/15"
            aria-label="Archive faculty"
          >
            <Archive size={15} />
          </button>
        </div>
      ) : (
        <div className="grid flex-1 grid-cols-2 gap-2.5 p-3">
          <ActionCard
            icon={PenLine}
            iconBg="bg-violet-500/10 border-violet-500/20 text-violet-300"
            label="Edit faculty details"
            onClick={() => setEditOpen(true)}
          />
          <ActionCard
            icon={Plus}
            iconBg="bg-blue-500/10 border-blue-500/20 text-blue-300"
            label="Add department"
            onClick={() => setCreateDepartmentOpen(true)}
          />
          <Link
            href={`/admin/departments?faculty=${faculty.id}`}
            className="flex min-h-[112px] w-full flex-col items-center justify-center gap-2 rounded-[12px] border border-[#1f2942] bg-[#111935] px-3 py-4 text-center transition hover:border-[#384979] hover:bg-[#131d3d]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-emerald-500/20 bg-emerald-500/10 text-emerald-300">
              <Eye size={15} strokeWidth={2} />
            </span>
            <span className="max-w-[10rem] text-[11px] font-medium leading-[1.35] text-slate-400">
              View departments
            </span>
          </Link>
          <ActionCard
            icon={Archive}
            iconBg="bg-rose-500/10 border-rose-500/20 text-rose-300"
            label="Archive faculty"
            onClick={() => setArchiveOpen(true)}
          />
        </div>
      )}

      {editOpen ? (
        <ModalShell
          title="Edit Faculty"
          description="Update this faculty record and refresh the detail view."
          isPending={isPending}
          onClose={closeEditModal}
          onSubmit={submitFaculty}
          submitLabel="Save Changes"
        >
          <input type="hidden" name="facultyId" value={faculty.id} />
          <FieldShell label="Faculty Code" required>
            <input
              name="code"
              required
              defaultValue={faculty.code}
              className={inputClassName("uppercase")}
            />
          </FieldShell>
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
            <FieldShell label="Faculty Name" required>
              <input
                name="name"
                required
                defaultValue={faculty.name}
                className={inputClassName()}
              />
            </FieldShell>
          </div>
          <div className="lg:col-span-2">
            <FieldShell label="Description">
              <textarea
                name="description"
                defaultValue={faculty.description ?? ""}
                className={textareaClassName()}
              />
            </FieldShell>
          </div>
        </ModalShell>
      ) : null}

      {createDepartmentOpen ? (
        <ModalShell
          title="Add Department"
          description={`Create a department under ${faculty.name}.`}
          isPending={isPending}
          onClose={closeCreateDepartmentModal}
          onSubmit={submitDepartment}
          submitLabel="Create Department"
        >
          <input type="hidden" name="facultyId" value={faculty.id} />
          <FieldShell label="Parent Faculty">
            <input readOnly value={faculty.name} className={inputClassName()} />
          </FieldShell>
          <FieldShell label="Department Code" required>
            <input
              name="code"
              required
              placeholder="e.g., CSC"
              className={inputClassName("uppercase")}
            />
          </FieldShell>
          <div className="lg:col-span-2">
            <FieldShell label="Department Name" required>
              <input
                name="name"
                required
                placeholder="Computer Science"
                className={inputClassName()}
              />
            </FieldShell>
          </div>
          <FieldShell label="Status" required>
            <select
              name="status"
              required
              defaultValue="active"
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
                placeholder="Optional context for admins."
                className={textareaClassName()}
              />
            </FieldShell>
          </div>
        </ModalShell>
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

export function FacultyDetailToolbar(props: FacultyDetailCrudActionsProps) {
  return <FacultyCrudActions {...props} layout="toolbar" />;
}

export function FacultyDetailActionPanel(props: FacultyDetailCrudActionsProps) {
  return <FacultyCrudActions {...props} layout="grid" />;
}
