import Image from "next/image";
import { notFound } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
	BookOpen,
	CalendarDays,
	Check,
	Clock3,
	Download,
	Database,
	Eye,
	FileText,
	Image as ImageIcon,
	Layers3,
	Tag,
	University,
	X,
} from "lucide-react";
import { SubmissionStatus as PrismaSubmissionStatus } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import {
	getLatestProfileImageUrls,
	getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import { AdminBackButton } from "../../_components/AdminBackButton";
import { AdminSubmissionAiProcessingPanel } from "../../_components/submissions/AdminSubmissionAiProcessingPanel";
import { AdminSubmissionDescriptionEditor } from "../../_components/submissions/AdminSubmissionDescriptionEditor";
import { AdminSubmissionDetailActions } from "../../_components/submissions/AdminSubmissionDetailActions";
import { AdminSubmissionPdfPreview } from "../../_components/submissions/AdminSubmissionPdfPreview";

type SubmissionStatus = "Pending" | "Approved" | "Rejected";

type TimelineItem = {
	title: string;
	description: string;
	time: string;
	icon: LucideIcon;
	tone: string;
};

type SubmissionDetail = {
	aiProcessing: {
		chunkCount: number;
		error: string | null;
		hasPreviews: boolean;
		hasThumbnail: boolean;
		processedAt: string | null;
		sectionCount: number;
		summaryCount: number;
		status: string;
	} | null;
	id: string;
	title: string;
	subtitle: string;
	fileUrl: string;
	downloadUrl: string;
	ext: string;
	size: string;
	pages: string;
	course: string;
	courseTitle: string;
	department: string;
	resourceType: string;
	submittedAt: string;
	submittedBy: string;
	submittedByImageUrl?: string | null;
	matricNo: string;
	studentStatus: string;
	level: string;
	avatarTone: string;
	description: string;
	canEditDescription: boolean;
	status: SubmissionStatus;
	timeline: TimelineItem[];
};

type DocumentStatusCardProps = {
	icon: LucideIcon;
	label: string;
	tone: string;
	value: string;
};

function submissionFileProxyUrl(submissionId: string, download = false) {
	const params = new URLSearchParams({ submissionId });

	if (download) {
		params.set("download", "1");
	}

	return `/api/admin/pdf-preview?${params.toString()}`;
}

function isUuid(value: string) {
	return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
		value,
	);
}

function formatEnumLabel(value: string) {
	return value
		.toLowerCase()
		.split("_")
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join(" ");
}

function formatFileSize(bytes: number | null | undefined) {
	if (!bytes) {
		return "No file";
	}

	if (bytes >= 1024 * 1024) {
		return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
	}

	if (bytes >= 1024) {
		return `${(bytes / 1024).toFixed(1)} KB`;
	}

	return `${bytes} B`;
}

function formatUserName(user: {
	email: string;
	firstName: string | null;
	lastName: string | null;
	username: string | null;
}) {
	const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();

	return name || user.username || user.email;
}

function mapSubmissionStatus(status: PrismaSubmissionStatus): SubmissionStatus {
	if (status === PrismaSubmissionStatus.APPROVED) {
		return "Approved";
	}

	if (
		status === PrismaSubmissionStatus.REJECTED ||
		status === PrismaSubmissionStatus.WITHDRAWN
	) {
		return "Rejected";
	}

	return "Pending";
}

function getExtension(fileName: string | null | undefined) {
	const extension = fileName
		?.split(".")
		.pop()
		?.replace(/[^a-zA-Z0-9]/g, "");

	return extension ? extension.slice(0, 4).toUpperCase() : "FILE";
}

function isTransientDatabaseError(error: unknown) {
	const message = error instanceof Error ? error.message : String(error);

	return [
		"Server has closed the connection",
		"Connection terminated",
		"ECONNRESET",
		"ECONNREFUSED",
	].some((pattern) => message.includes(pattern));
}

async function retryTransientDatabaseRead<T>(read: () => Promise<T>) {
	try {
		return await read();
	} catch (error) {
		if (!isTransientDatabaseError(error)) {
			throw error;
		}

		await new Promise((resolve) => setTimeout(resolve, 150));
		return read();
	}
}

async function getDatabaseSubmission(
	submissionId: string,
): Promise<SubmissionDetail | null> {
	if (!isUuid(submissionId)) {
		return null;
	}

	const submission = await retryTransientDatabaseRead(() =>
		prisma.resourceSubmission.findFirst({
			where: { id: submissionId, deletedAt: null },
			include: {
				course: {
					select: {
						code: true,
						title: true,
						department: { select: { name: true } },
						level: { select: { name: true } },
					},
				},
				files: {
					orderBy: { sortOrder: "asc" },
					take: 1,
					select: {
						fileName: true,
						sizeBytes: true,
						uploadedDocument: {
							select: {
								_count: {
									select: {
										chunks: true,
										previewPages: true,
										sections: true,
										summaries: true,
									},
								},
								processedAt: true,
								processingError: true,
								processingStatus: true,
								thumbnailUrl: true,
							},
						},
						url: true,
					},
				},
				submitter: {
					select: {
						email: true,
						firstName: true,
						id: true,
						imageUrl: true,
						lastName: true,
						role: true,
						username: true,
						studentProfile: {
							select: {
								matricNumber: true,
								level: { select: { name: true } },
								department: { select: { name: true } },
							},
						},
					},
				},
			},
		}),
	);

	if (!submission) {
		return null;
	}

	const file = submission.files[0];
	const fileName = file?.fileName ?? submission.title;
	const sourceUrl = submissionFileProxyUrl(submission.id);
	const submittedAt = new Intl.DateTimeFormat("en-US", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(submission.createdAt);
	const submittedBy = formatUserName(submission.submitter);
	const profileImageUrls = await getLatestProfileImageUrls([
		submission.submitter.id,
	]);
	const department =
		submission.course?.department?.name ??
		submission.submitter.studentProfile?.department?.name ??
		"Unassigned";

	return {
		aiProcessing: file?.uploadedDocument
			? {
					chunkCount: file.uploadedDocument._count.chunks,
					error: file.uploadedDocument.processingError,
					hasPreviews: file.uploadedDocument._count.previewPages > 0,
					hasThumbnail: Boolean(file.uploadedDocument.thumbnailUrl),
					processedAt: file.uploadedDocument.processedAt
						? new Intl.DateTimeFormat("en-US", {
								dateStyle: "medium",
								timeStyle: "short",
							}).format(file.uploadedDocument.processedAt)
						: null,
					sectionCount: file.uploadedDocument._count.sections,
					summaryCount: file.uploadedDocument._count.summaries,
					status: file.uploadedDocument.processingStatus,
				}
			: null,
		id: submission.id,
		title: fileName,
		subtitle: "Student-uploaded material submitted for admin review",
		fileUrl: sourceUrl,
		downloadUrl: submissionFileProxyUrl(submission.id, true),
		ext: getExtension(fileName),
		size: formatFileSize(file?.sizeBytes),
		pages: "N/A",
		course: submission.course?.code ?? "Unassigned",
		courseTitle: submission.course?.title ?? "No course mapped",
		department,
		resourceType: formatEnumLabel(submission.type),
		submittedAt,
		submittedBy,
		submittedByImageUrl: getResolvedProfileImageUrl({
			fallbackUrl: submission.submitter.imageUrl,
			latestImageUrls: profileImageUrls,
			userId: submission.submitter.id,
		}),
		matricNo: submission.submitter.studentProfile?.matricNumber ?? "N/A",
		studentStatus: formatEnumLabel(submission.submitter.role),
		level:
			submission.course?.level?.name ??
			submission.submitter.studentProfile?.level?.name ??
			"Unassigned",
		avatarTone: "bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-900",
		description: submission.description ?? "",
		canEditDescription: submission.status !== PrismaSubmissionStatus.WITHDRAWN,
		status: mapSubmissionStatus(submission.status),
		timeline: [
			{
				title: `Uploaded by ${submittedBy}`,
				description: "File uploaded successfully",
				time: submittedAt,
				icon: FileText,
				tone: "border-blue-500/25 bg-blue-500/14 text-blue-300",
			},
			{
				title: formatEnumLabel(submission.status),
				description: "Current moderation status",
				time: submission.reviewedAt
					? new Intl.DateTimeFormat("en-US", {
							dateStyle: "medium",
							timeStyle: "short",
						}).format(submission.reviewedAt)
					: submittedAt,
				icon:
					submission.status === PrismaSubmissionStatus.APPROVED
						? Check
						: submission.status === PrismaSubmissionStatus.REJECTED
							? X
							: Clock3,
				tone:
					submission.status === PrismaSubmissionStatus.APPROVED
						? "border-emerald-500/25 bg-emerald-500/14 text-emerald-300"
						: submission.status === PrismaSubmissionStatus.REJECTED
							? "border-rose-500/25 bg-rose-500/14 text-rose-300"
							: "border-amber-500/25 bg-amber-500/14 text-amber-300",
			},
		],
	};
}

function initials(name: string) {
	return name
		.split(" ")
		.map((part) => part[0] ?? "")
		.join("")
		.slice(0, 2)
		.toUpperCase();
}

function StatusChip({ status }: { status: SubmissionStatus }) {
	const tone =
		status === "Approved"
			? "border-emerald-500/20 bg-emerald-500/14 text-emerald-200"
			: status === "Rejected"
				? "border-rose-500/20 bg-rose-500/14 text-rose-200"
				: "border-amber-500/20 bg-amber-500/14 text-amber-200";

	return (
		<span
			className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${tone}`}
		>
			<span className="h-1.5 w-1.5 rounded-full bg-current" />
			{status === "Pending" ? "Pending Review" : status}
		</span>
	);
}

function Panel({
	title,
	children,
}: {
	title: string;
	children: React.ReactNode;
}) {
	return (
		<section className="rounded-[14px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
			<div className="border-b border-[#1a2238] px-4 py-3">
				<h2 className="text-[13px] font-semibold text-slate-100">{title}</h2>
			</div>
			<div className="p-4">{children}</div>
		</section>
	);
}

function DetailRow({
	icon: Icon,
	label,
	value,
}: {
	icon: LucideIcon;
	label: string;
	value: string;
}) {
	return (
		<div className="flex min-w-0 items-center gap-3">
			<span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#10172b] text-slate-300">
				<Icon className="h-4 w-4" />
			</span>
			<div className="min-w-0">
				<p className="text-[11px] text-slate-500">{label}</p>
				<p className="truncate text-[12.5px] font-medium text-slate-100">
					{value}
				</p>
			</div>
		</div>
	);
}

function DocumentStatusCard({
	icon: Icon,
	label,
	tone,
	value,
}: DocumentStatusCardProps) {
	return (
		<div className={`rounded-[12px] border px-3 py-3 ${tone}`}>
			<div className="flex items-center gap-2">
				<Icon className="h-4 w-4" />
				<p className="text-[11px] font-semibold uppercase tracking-[0.05em] opacity-80">
					{label}
				</p>
			</div>
			<p className="mt-2 text-[18px] font-semibold tracking-[-0.03em]">{value}</p>
		</div>
	);
}

export default async function AdminSubmissionDetailPage({
	params,
}: {
	params: Promise<{ submissionId: string }>;
}) {
	const { submissionId } = await params;
	const submission = await getDatabaseSubmission(submissionId);

	if (!submission) {
		notFound();
	}
	const canGenerateDescription =
		Boolean(submission.aiProcessing) &&
		(submission.aiProcessing?.chunkCount ?? 0) +
			(submission.aiProcessing?.summaryCount ?? 0) >
			0;
	const descriptionGenerateReason = !submission.aiProcessing
		? "No uploaded document is linked."
		: !submission.canEditDescription
			? "Withdrawn submissions cannot be edited."
			: (submission.aiProcessing.chunkCount + submission.aiProcessing.summaryCount) === 0
				? "Process the document before generating a description."
				: null;

	return (
		<div className="mx-auto w-full max-w-[1320px] space-y-4">
			<div className="space-y-2">
				<div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
					<div>
						<AdminBackButton className="mb-2 inline-flex w-fit items-center gap-2 text-[13px] font-medium text-slate-400 transition hover:text-slate-100">
							Back to submissions
						</AdminBackButton>
						<h1 className="text-[26px] font-semibold tracking-[-0.04em] text-slate-50">
							Submission Review
						</h1>
					</div>
				</div>
			</div>

			<div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
				<main className="space-y-4">
					<section className="rounded-[14px] border border-[#1c2740] bg-[#0d1326] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
						<div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
							<div className="flex min-w-0 items-center gap-4">
								<div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[11px] border border-rose-500/40 bg-rose-500/12 text-rose-300">
									<FileText className="h-7 w-7" />
								</div>
								<div className="min-w-0">
									<div className="flex flex-wrap items-center gap-2">
										<h2 className="truncate text-[19px] font-semibold tracking-[-0.03em] text-slate-50">
											{submission.title}
										</h2>
										<StatusChip status={submission.status} />
									</div>
									<p className="mt-1 text-[13px] text-slate-400">
										{submission.subtitle}
									</p>
								</div>
							</div>
							<div className="border-[#25314d] text-left lg:border-l lg:pl-5">
								<p className="text-[11px] font-semibold text-slate-500">
									Submitted at
								</p>
								<p className="mt-1 text-[12.5px] font-medium text-slate-100">
									{submission.submittedAt}
								</p>
							</div>
						</div>
					</section>

					<Panel title="File Preview">
						<AdminSubmissionPdfPreview
							downloadUrl={submission.downloadUrl}
							fileUrl={submission.fileUrl}
							fileName={submission.title}
						/>
					</Panel>

					<Panel title="Description / Summary">
						<AdminSubmissionDescriptionEditor
							key={`${submission.id}-${submission.description}`}
							canGenerate={canGenerateDescription}
							description={submission.description}
							generateDisabledReason={descriptionGenerateReason}
							isEditable={submission.canEditDescription}
							submissionId={submission.id}
						/>
					</Panel>

					<Panel title="Document Controls">
						{submission.aiProcessing ? (
							<div className="space-y-3">
								<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
									<DocumentStatusCard
										icon={Clock3}
										label="Status"
										tone={
											submission.aiProcessing.status === "READY"
												? "border-emerald-500/25 bg-emerald-500/10 text-emerald-200"
												: submission.aiProcessing.status === "FAILED"
													? "border-rose-500/25 bg-rose-500/10 text-rose-200"
													: "border-sky-500/25 bg-sky-500/10 text-sky-200"
										}
										value={formatEnumLabel(submission.aiProcessing.status)}
									/>
									<DocumentStatusCard
										icon={Database}
										label="Chunks"
										tone="border-indigo-500/25 bg-indigo-500/10 text-indigo-200"
										value={submission.aiProcessing.chunkCount.toString()}
									/>
									<DocumentStatusCard
										icon={Layers3}
										label="Structure"
										tone="border-violet-500/25 bg-violet-500/10 text-violet-200"
										value={`${submission.aiProcessing.sectionCount} sections / ${submission.aiProcessing.summaryCount} summaries`}
									/>
									<DocumentStatusCard
										icon={ImageIcon}
										label="Thumbnail"
										tone={
											submission.aiProcessing.hasThumbnail
												? "border-emerald-500/25 bg-emerald-500/10 text-emerald-200"
												: "border-amber-500/25 bg-amber-500/10 text-amber-200"
										}
										value={submission.aiProcessing.hasThumbnail ? "Available" : "Missing"}
									/>
								</div>
								<p className="text-[12px] leading-5 text-slate-500">
									{submission.aiProcessing.processedAt
										? `Last processed ${submission.aiProcessing.processedAt}.`
										: "This document has not recorded a completed processing time yet."}
								</p>
							</div>
						) : (
							<p className="rounded-[12px] border border-amber-500/25 bg-amber-500/10 px-3 py-3 text-[12.5px] leading-5 text-amber-200">
								No uploaded document is linked to this submission.
							</p>
						)}
					</Panel>

					<Panel title="Submission Details">
						<div className="grid gap-4 sm:grid-cols-2">
							<DetailRow
								icon={BookOpen}
								label="Course"
								value={`${submission.course} - ${submission.courseTitle}`}
							/>
							<DetailRow
								icon={University}
								label="Department"
								value={submission.department}
							/>
							<DetailRow
								icon={Tag}
								label="Resource Type"
								value={submission.resourceType}
							/>
							<DetailRow
								icon={FileText}
								label="File Size"
								value={submission.size}
							/>
							<DetailRow
								icon={CalendarDays}
								label="Submitted At"
								value={submission.submittedAt}
							/>
							<DetailRow
								icon={FileText}
								label="Pages"
								value={submission.pages}
							/>
						</div>
					</Panel>

				</main>

				<aside className="space-y-4">
					<Panel title="Submitted By">
						<div className="flex items-start gap-4">
							{submission.submittedByImageUrl ? (
								<Image
									src={submission.submittedByImageUrl}
									alt={`${submission.submittedBy} profile image`}
									width={64}
									height={64}
									className="h-16 w-16 shrink-0 rounded-full object-cover ring-1 ring-white/10"
									unoptimized
								/>
							) : (
								<div
									className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-[16px] font-semibold ${submission.avatarTone}`}
								>
									{initials(submission.submittedBy)}
								</div>
							)}
							<div className="min-w-0 flex-1">
								<div className="flex flex-wrap items-center gap-2">
									<h3 className="truncate text-[15px] font-semibold text-slate-50">
										{submission.submittedBy}
									</h3>
									<span className="rounded-full border border-emerald-500/18 bg-emerald-500/14 px-2 py-0.5 text-[10.5px] text-emerald-200">
										{submission.studentStatus}
									</span>
								</div>
								<dl className="mt-3 grid grid-cols-[92px_1fr] gap-y-2 text-[12px]">
									<dt className="text-slate-500">Matric No.</dt>
									<dd className="text-slate-200">{submission.matricNo}</dd>
									<dt className="text-slate-500">Department</dt>
									<dd className="text-slate-200">{submission.department}</dd>
									<dt className="text-slate-500">Level</dt>
									<dd className="text-slate-200">{submission.level}</dd>
								</dl>
							</div>
						</div>
					</Panel>

					<Panel title="Review Actions">
						<AdminSubmissionDetailActions
							fileName={submission.title}
							status={submission.status}
							submissionId={submission.id}
						/>
					</Panel>

					<Panel title="AI Preparation">
						{submission.aiProcessing ? (
							<AdminSubmissionAiProcessingPanel
								chunkCount={submission.aiProcessing.chunkCount}
								error={submission.aiProcessing.error}
								hasPreviews={submission.aiProcessing.hasPreviews}
								hasThumbnail={submission.aiProcessing.hasThumbnail}
								status={submission.aiProcessing.status}
								submissionId={submission.id}
							/>
						) : (
							<p className="rounded-[12px] border border-amber-500/25 bg-amber-500/10 px-3 py-3 text-[12.5px] leading-5 text-amber-200">
								No uploaded document is linked to this submission.
							</p>
						)}
					</Panel>

					<div className="grid grid-cols-2 gap-3">
						<a
							href={submission.downloadUrl}
							download={submission.title}
							className="inline-flex h-11 items-center justify-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0d1326] text-[13px] font-semibold text-slate-300 transition hover:border-indigo-500/25 hover:text-slate-100"
						>
							<Download className="h-4 w-4" />
							Download
						</a>
						<a
							href={submission.fileUrl}
							target="_blank"
							rel="noreferrer"
							className="inline-flex h-11 items-center justify-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0d1326] text-[13px] font-semibold text-slate-300 transition hover:border-indigo-500/25 hover:text-slate-100"
						>
							<Eye className="h-4 w-4" />
							Preview File
						</a>
					</div>

					<Panel title="Reviewer Note">
						<textarea
							name="reviewerNote"
							placeholder="Add a note for the student (optional)..."
							maxLength={500}
							className="min-h-[84px] w-full resize-none rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 py-2 text-[12.5px] leading-5 text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-indigo-500/45"
						/>
						<p className="mt-1.5 text-right text-[11px] text-slate-500">
							0 / 500
						</p>
					</Panel>

					<Panel title="Activity Timeline">
						<div className="space-y-4">
							{submission.timeline.map((item, index) => {
								const Icon = item.icon;

								return (
									<div key={item.title} className="relative flex gap-3">
										{index < submission.timeline.length - 1 ? (
											<span className="absolute left-4 top-8 h-[calc(100%+0.5rem)] w-px bg-[#25314d]" />
										) : null}
										<span
											className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${item.tone}`}
										>
											<Icon className="h-4 w-4" />
										</span>
										<div className="min-w-0 flex-1">
											<div className="flex items-start justify-between gap-3">
												<div>
													<p className="text-[12.5px] font-semibold text-slate-100">
														{item.title}
													</p>
													<p className="mt-0.5 text-[11.5px] text-slate-500">
														{item.description}
													</p>
												</div>
												<p className="shrink-0 text-right text-[11px] text-slate-500">
													{item.time}
												</p>
											</div>
										</div>
									</div>
								);
							})}
						</div>
					</Panel>
				</aside>
			</div>
		</div>
	);
}
