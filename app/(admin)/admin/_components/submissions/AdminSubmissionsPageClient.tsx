"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
	CheckCircle2,
	ChevronDown,
	ChevronLeft,
	ChevronRight,
	Download,
	Eye,
	MoreVertical,
	Plus,
	Search,
} from "lucide-react";
import { AdminConfirmModal } from "../AdminConfirmModal";

type ConfirmAction = {
	title: string;
	description: string;
	confirmLabel: string;
	tone?: "danger" | "success" | "default";
	onConfirm: () => void;
};

type SubmissionStatus = "Pending" | "Approved" | "Rejected";
type Submission = {
	id: string;
	title: string;
	size: string;
	ext: string;
	extTone: string;
	course: string;
	courseTone: string;
	submittedBy: string;
	submittedByMeta: string;
	submittedAt: string;
	status: SubmissionStatus;
	statusTone: string;
	avatarTone: string;
};

const statusToneByStatus: Record<SubmissionStatus, string> = {
	Pending: "border-amber-500/18 bg-amber-500/14 text-amber-200",
	Approved: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
	Rejected: "border-rose-500/18 bg-rose-500/14 text-rose-200",
};

const stats: Array<{
	label: string;
	value: string;
	sub: string;
	icon: typeof CheckCircle2;
	iconBg: string;
}> = [];

const submissions: Submission[] = [];

function initials(name: string) {
	return name
		.split(" ")
		.map((part) => part[0] ?? "")
		.join("")
		.slice(0, 2)
		.toUpperCase();
}

function submissionHref(id: string) {
	return `/admin/submissions/${id.toLowerCase()}`;
}

function SelectFilter({
	label,
	value,
	options,
	onChange,
}: {
	label: string;
	value: string;
	options: string[];
	onChange: (value: string) => void;
}) {
	return (
		<label className="relative inline-flex h-9 items-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-medium text-slate-200 transition focus-within:border-indigo-500/25">
			<span className="sr-only">{label}</span>
			<select
				value={value}
				onChange={(event) => onChange(event.target.value)}
				className="h-full appearance-none rounded-[10px] bg-transparent pl-3 pr-8 text-[12px] font-medium text-slate-200 outline-none"
			>
				{options.map((option) => (
					<option key={option} value={option} className="bg-[#0b1120]">
						{option}
					</option>
				))}
			</select>
			<ChevronDown
				size={13}
				className="pointer-events-none absolute right-3 text-slate-500"
			/>
		</label>
	);
}

export function AdminSubmissionsPageClient() {
	const [submissionRows, setSubmissionRows] = useState<Submission[]>(() =>
		submissions.map((submission) => ({
			...submission,
			status: submission.status as SubmissionStatus,
		})),
	);
	const [search, setSearch] = useState("");
	const [statusFilter, setStatusFilter] = useState("All Status");
	const [typeFilter, setTypeFilter] = useState("All Types");
	const [courseFilter, setCourseFilter] = useState("All Courses");
	const [openMenuId, setOpenMenuId] = useState<string | null>(null);
	const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(
		null,
	);
	const menuRef = useRef<HTMLDivElement | null>(null);

	const statusOptions = useMemo(
		() => ["All Status", "Pending", "Approved", "Rejected"],
		[],
	);
	const typeOptions = useMemo(
		() => [
			"All Types",
			...Array.from(new Set(submissionRows.map((item) => item.ext))),
		],
		[submissionRows],
	);
	const courseOptions = useMemo(
		() => [
			"All Courses",
			...Array.from(new Set(submissionRows.map((item) => item.course))),
		],
		[submissionRows],
	);
	const filteredSubmissions = useMemo(() => {
		const normalizedSearch = search.trim().toLowerCase();

		return submissionRows.filter((submission) => {
			const matchesSearch =
				!normalizedSearch ||
				[
					submission.title,
					submission.id,
					submission.course,
					submission.submittedBy,
					submission.submittedByMeta,
				]
					.join(" ")
					.toLowerCase()
					.includes(normalizedSearch);
			const matchesStatus =
				statusFilter === "All Status" || submission.status === statusFilter;
			const matchesType =
				typeFilter === "All Types" || submission.ext === typeFilter;
			const matchesCourse =
				courseFilter === "All Courses" || submission.course === courseFilter;

			return matchesSearch && matchesStatus && matchesType && matchesCourse;
		});
	}, [courseFilter, search, statusFilter, submissionRows, typeFilter]);

	const pendingCount = submissionRows.filter(
		(submission) => submission.status === "Pending",
	).length;

	function updateSubmissionStatus(id: string, status: SubmissionStatus) {
		setSubmissionRows((current) =>
			current.map((submission) =>
				submission.id === id
					? {
							...submission,
							status,
							statusTone: statusToneByStatus[status],
						}
					: submission,
			),
		);
	}

	function requestStatusChange(
		submission: Submission,
		status: SubmissionStatus,
	) {
		const isApproval = status === "Approved";

		setOpenMenuId(null);
		setConfirmAction({
			title: isApproval ? "Approve submission?" : "Reject submission?",
			description: isApproval
				? `${submission.title} will become available in the student resource library after approval.`
				: `${submission.title} will be marked rejected and removed from the pending review queue.`,
			confirmLabel: isApproval ? "Approve submission" : "Reject submission",
			tone: isApproval ? "success" : "danger",
			onConfirm: () => updateSubmissionStatus(submission.id, status),
		});
	}

	useEffect(() => {
		function handlePointerDown(event: MouseEvent) {
			if (!menuRef.current) return;
			if (!menuRef.current.contains(event.target as Node)) {
				setOpenMenuId(null);
			}
		}

		document.addEventListener("mousedown", handlePointerDown);
		return () => document.removeEventListener("mousedown", handlePointerDown);
	}, []);

	return (
		<div className="mx-auto w-full max-w-[1240px] space-y-4">
			<div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
				<div>
					<h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
						Submissions
					</h1>
					<p className="mt-1.5 text-[13px] text-slate-400">
						Review and moderate all incoming resource submissions.
					</p>
				</div>

				<div className="flex flex-wrap items-center gap-2.5">
					<button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
						<Download size={14} />
						Export Submissions
					</button>
					<button
						type="button"
						onClick={() => setStatusFilter("Pending")}
						className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600"
					>
						<Plus size={14} />
						Review Queue ({pendingCount})
					</button>
				</div>
			</div>

			<section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
				<div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))]">
					{stats.map((stat) => (
						<article
							key={stat.label}
							className="group relative overflow-hidden rounded-[14px] border border-white/[0.06] bg-[linear-gradient(180deg,#10172b_0%,#0b1120_100%)] px-3.5 py-3 transition hover:border-violet-400/20"
						>
							<div className="flex items-start justify-between gap-2">
								<p className="truncate text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
									{stat.label}
								</p>
								<div
									className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border ${stat.iconBg}`}
								>
									<stat.icon className="h-3 w-3" strokeWidth={2} />
								</div>
							</div>

							<div className="mt-2 flex items-end justify-between gap-2">
								<h3 className="text-[20px] font-semibold leading-none tracking-[-0.04em] text-slate-50">
									{stat.value}
								</h3>
							</div>

							<p className="mt-1 text-[10.5px] text-slate-500">{stat.sub}</p>
						</article>
					))}
				</div>
			</section>

			<section className="relative rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
				<div className="border-b border-[#1a2238] bg-[#10172b]/65 px-4 py-3">
					<div className="flex flex-col gap-3">
						<div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
							<div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center xl:flex-nowrap">
								<div className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]">
									<Search size={15} className="shrink-0 text-slate-500" />
									<input
										value={search}
										onChange={(event) => setSearch(event.target.value)}
										placeholder="Search submissions..."
										className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
									/>
								</div>

								<div className="flex flex-wrap gap-2">
									<SelectFilter
										label="Filter by status"
										value={statusFilter}
										options={statusOptions}
										onChange={setStatusFilter}
									/>
									<SelectFilter
										label="Filter by file type"
										value={typeFilter}
										options={typeOptions}
										onChange={setTypeFilter}
									/>
									<SelectFilter
										label="Filter by course"
										value={courseFilter}
										options={courseOptions}
										onChange={setCourseFilter}
									/>
								</div>
							</div>
						</div>
					</div>
				</div>

				<div className="overflow-visible">
					<table className="w-full border-collapse">
						<thead>
							<tr className="bg-[#0f1629]">
								<th className="w-[34%] border-b border-[#1a2238] px-4 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
									File
								</th>
								<th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
									Course
								</th>
								<th className="w-[22%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
									Submitted By
								</th>
								<th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
									Submitted
								</th>
								<th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
									Status
								</th>
								<th className="w-[12%] border-b border-[#1a2238] px-4 py-3 text-center text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
									Actions
								</th>
							</tr>
						</thead>

						<tbody>
							{filteredSubmissions.map((submission) => (
								<tr
									key={submission.id}
									className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
								>
									<td className="px-4 py-3.5">
										<div className="flex min-w-0 items-center gap-3">
											<div
												className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[8.5px] font-bold tracking-[0.03em] ${submission.extTone}`}
											>
												{submission.ext}
											</div>
											<div className="min-w-0">
												<div className="flex items-center gap-2">
													<div className="truncate text-[12.5px] font-medium text-slate-100">
														{submission.title}
													</div>
													<span className="inline-flex rounded-full bg-violet-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-violet-200">
														{submission.id}
													</span>
												</div>
												<div className="mt-0.5 truncate text-[10.5px] text-slate-500">
													{submission.size}
												</div>
											</div>
										</div>
									</td>

									<td className="px-3 py-3.5">
										<span
											className={`inline-flex max-w-full items-center truncate rounded-full border px-2.5 py-0.5 text-[10.5px] ${submission.courseTone}`}
										>
											{submission.course}
										</span>
									</td>

									<td className="px-3 py-3.5">
										<div className="flex min-w-0 items-center gap-3">
											<div
												className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${submission.avatarTone}`}
											>
												{initials(submission.submittedBy)}
											</div>
											<div className="min-w-0">
												<div className="truncate text-[12.5px] font-medium text-slate-100">
													{submission.submittedBy}
												</div>
												<div className="mt-0.5 truncate text-[10.5px] text-slate-500">
													{submission.submittedByMeta}
												</div>
											</div>
										</div>
									</td>

									<td className="px-3 py-3.5 text-[12px] text-slate-400">
										{submission.submittedAt}
									</td>

									<td className="px-3 py-3.5">
										<span
											className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${submission.statusTone}`}
										>
											{submission.status}
										</span>
									</td>

									<td className="px-4 py-3.5">
										<div className="flex justify-center gap-1.5">
											<Link
												href={submissionHref(submission.id)}
												className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300"
												aria-label={`View ${submission.title}`}
											>
												<Eye size={12.5} />
											</Link>

											<div
												className="relative"
												ref={openMenuId === submission.id ? menuRef : null}
											>
												<button
													type="button"
													onClick={() =>
														setOpenMenuId((current) =>
															current === submission.id ? null : submission.id,
														)
													}
													className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300"
													aria-label={`Open actions for ${submission.title}`}
												>
													<MoreVertical size={12.5} />
												</button>

												{openMenuId === submission.id ? (
													<div className="absolute right-0 top-9 z-50 w-40 rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.28)]">
														<Link
															href={submissionHref(submission.id)}
															className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
														>
															View file
														</Link>
														<button
															type="button"
															onClick={() =>
																requestStatusChange(submission, "Approved")
															}
															className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-emerald-300 transition hover:bg-emerald-500/10"
														>
															Approve
														</button>
														<button
															type="button"
															onClick={() =>
																requestStatusChange(submission, "Rejected")
															}
															className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10"
														>
															Reject
														</button>
													</div>
												) : null}
											</div>
										</div>
									</td>
								</tr>
							))}
						</tbody>
					</table>
					{filteredSubmissions.length === 0 ? (
						<div className="border-t border-[#1a2238] px-4 py-10 text-center">
							<p className="text-[13px] font-medium text-slate-300">
								No submissions match those filters.
							</p>
							<button
								type="button"
								onClick={() => {
									setSearch("");
									setStatusFilter("All Status");
									setTypeFilter("All Types");
									setCourseFilter("All Courses");
								}}
								className="mt-3 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 py-2 text-[12px] text-slate-300 transition hover:border-indigo-500/25 hover:text-indigo-200"
							>
								Reset filters
							</button>
						</div>
					) : null}
				</div>
			</section>

			<div className="flex justify-center rounded-[18px] border border-[#1c2740] bg-[#0d1326] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
				<div className="flex items-center gap-1">
					<div className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
						<ChevronLeft size={14} />
					</div>
					<button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 text-[12px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)]">
						1
					</button>
					<button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-medium text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
						2
					</button>
					<button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-medium text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
						3
					</button>
					<button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-medium text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
						4
					</button>
					<span className="px-1.5 text-[12px] text-slate-500">...</span>
					<button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-medium text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
						9
					</button>
					<div className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
						<ChevronRight size={14} />
					</div>
				</div>
			</div>

			<AdminConfirmModal
				open={Boolean(confirmAction)}
				title={confirmAction?.title ?? ""}
				description={confirmAction?.description ?? ""}
				confirmLabel={confirmAction?.confirmLabel ?? "Confirm"}
				tone={confirmAction?.tone}
				onClose={() => setConfirmAction(null)}
				onConfirm={() => {
					confirmAction?.onConfirm();
					setConfirmAction(null);
				}}
			/>
		</div>
	);
}



