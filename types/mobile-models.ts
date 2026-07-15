// Auto-generated mobile types
// These types are derived from the Prisma schema and are safe to use in a mobile app (e.g. React Native/Expo).

export enum UserRole {
  STUDENT = "STUDENT",
  ADMIN = "ADMIN"
}

export enum UserStatus {
  ACTIVE = "ACTIVE",
  SUSPENDED = "SUSPENDED",
  DEACTIVATED = "DEACTIVATED"
}

export enum StudentStatus {
  ACTIVE = "ACTIVE",
  GRADUATED = "GRADUATED",
  WITHDRAWN = "WITHDRAWN",
  SUSPENDED = "SUSPENDED"
}

export enum EnrollmentStatus {
  ACTIVE = "ACTIVE",
  COMPLETED = "COMPLETED",
  DROPPED = "DROPPED",
  ARCHIVED = "ARCHIVED"
}

export enum ResourceType {
  LECTURE_NOTE = "LECTURE_NOTE",
  STUDENT_NOTE = "STUDENT_NOTE",
  PAST_QUESTION = "PAST_QUESTION",
  PAST_QUESTION_SOLUTION = "PAST_QUESTION_SOLUTION",
  SLIDE = "SLIDE",
  TEXTBOOK = "TEXTBOOK",
  HANDOUT = "HANDOUT",
  LAB_MANUAL = "LAB_MANUAL",
  ASSIGNMENT = "ASSIGNMENT",
  ASSIGNMENT_SOLUTION = "ASSIGNMENT_SOLUTION",
  CODE_TEMPLATE = "CODE_TEMPLATE",
  CHEAT_SHEET = "CHEAT_SHEET",
  OTHER = "OTHER"
}

export enum ResourceStatus {
  DRAFT = "DRAFT",
  PENDING_REVIEW = "PENDING_REVIEW",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
  ARCHIVED = "ARCHIVED"
}

export enum ResourceVisibility {
  PUBLIC = "PUBLIC",
  STUDENTS_ONLY = "STUDENTS_ONLY",
  COURSE_ONLY = "COURSE_ONLY",
  ADMINS_ONLY = "ADMINS_ONLY"
}

export enum SubmissionStatus {
  SUBMITTED = "SUBMITTED",
  UNDER_REVIEW = "UNDER_REVIEW",
  CHANGES_REQUESTED = "CHANGES_REQUESTED",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
  WITHDRAWN = "WITHDRAWN"
}

export enum ModerationAction {
  SUBMITTED = "SUBMITTED",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
  CHANGES_REQUESTED = "CHANGES_REQUESTED",
  ARCHIVED = "ARCHIVED",
  RESTORED = "RESTORED"
}

export enum ResourceReportReason {
  INAPPROPRIATE = "INAPPROPRIATE",
  COPYRIGHT = "COPYRIGHT",
  MISLEADING = "MISLEADING",
  SPAM = "SPAM",
  WRONG_COURSE = "WRONG_COURSE",
  BROKEN_FILE = "BROKEN_FILE",
  OTHER = "OTHER"
}

export enum ResourceReportStatus {
  OPEN = "OPEN",
  REVIEWING = "REVIEWING",
  RESOLVED = "RESOLVED",
  DISMISSED = "DISMISSED"
}

export enum ExamType {
  QUIZ = "QUIZ",
  TEST = "TEST",
  MIDTERM = "MIDTERM",
  EXAM = "EXAM",
  PRACTICAL = "PRACTICAL",
  OTHER = "OTHER"
}

export enum ContentStatus {
  DRAFT = "DRAFT",
  SCHEDULED = "SCHEDULED",
  PUBLISHED = "PUBLISHED",
  ARCHIVED = "ARCHIVED"
}

export enum UpdateType {
  GENERAL = "GENERAL",
  ACADEMIC = "ACADEMIC",
  RESOURCE = "RESOURCE",
  PAYMENT = "PAYMENT",
  SYSTEM = "SYSTEM",
  EVENT = "EVENT"
}

export enum AdminMessageType {
  ANNOUNCEMENT = "ANNOUNCEMENT",
  MAINTENANCE = "MAINTENANCE",
  NEW_FEATURE = "NEW_FEATURE",
  RESOURCE_UPDATE = "RESOURCE_UPDATE",
  POLICY_SAFETY = "POLICY_SAFETY",
  ACCOUNT_NOTICE = "ACCOUNT_NOTICE",
  PROMOTION = "PROMOTION"
}

export enum AdminMessageChannel {
  IN_APP = "IN_APP",
  EMAIL = "EMAIL",
  BOTH = "BOTH"
}

export enum AdminMessageAudience {
  ALL_STUDENTS = "ALL_STUDENTS",
  UNIVERSITY = "UNIVERSITY",
  FACULTY = "FACULTY",
  DEPARTMENT = "DEPARTMENT",
  LEVEL = "LEVEL",
  RESOURCE_UPLOADERS = "RESOURCE_UPLOADERS",
  WAITLIST = "WAITLIST",
  SPECIFIC_STUDENTS = "SPECIFIC_STUDENTS"
}

export enum AdminMessageStatus {
  DRAFT = "DRAFT",
  QUEUED = "QUEUED",
  SCHEDULED = "SCHEDULED",
  SENDING = "SENDING",
  SENT = "SENT",
  CANCELED = "CANCELED",
  FAILED = "FAILED",
  ARCHIVED = "ARCHIVED"
}

export enum AdminMessageRecipientStatus {
  PENDING = "PENDING",
  DELIVERED = "DELIVERED",
  READ = "READ",
  EMAIL_SENT = "EMAIL_SENT",
  FAILED = "FAILED",
  SKIPPED = "SKIPPED"
}

export enum NotificationStatus {
  UNREAD = "UNREAD",
  READ = "READ",
  ARCHIVED = "ARCHIVED"
}

export enum VerificationType {
  STUDENT_ID = "STUDENT_ID",
  MATRIC_NUMBER = "MATRIC_NUMBER",
  UNIVERSITY_EMAIL = "UNIVERSITY_EMAIL",
  PROFILE_IDENTITY = "PROFILE_IDENTITY",
  CONTRIBUTOR = "CONTRIBUTOR",
  RESOURCE_SOURCE = "RESOURCE_SOURCE",
  OTHER = "OTHER"
}

export enum VerificationStatus {
  PENDING = "PENDING",
  IN_REVIEW = "IN_REVIEW",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
  CANCELED = "CANCELED",
  EXPIRED = "EXPIRED"
}

export enum ToolKey {
  AI_NOTE_SUMMARIZER = "AI_NOTE_SUMMARIZER",
  PDF_CHAT = "PDF_CHAT",
  QUIZ_GENERATOR = "QUIZ_GENERATOR",
  GPA_CALCULATOR = "GPA_CALCULATOR",
  TIMETABLE_PLANNER = "TIMETABLE_PLANNER",
  FLASHCARD_GENERATOR = "FLASHCARD_GENERATOR",
  ASSIGNMENT_ANALYZER = "ASSIGNMENT_ANALYZER",
  PAST_QUESTIONS_SOLVER = "PAST_QUESTIONS_SOLVER"
}

export enum ToolTier {
  FREE = "FREE",
  PRO = "PRO",
  ADMIN = "ADMIN"
}

export enum ToolSessionStatus {
  DRAFT = "DRAFT",
  RUNNING = "RUNNING",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
  SAVED = "SAVED",
  ARCHIVED = "ARCHIVED"
}

export enum UploadedDocumentPurpose {
  RESOURCE_FILE = "RESOURCE_FILE",
  TOOL_INPUT = "TOOL_INPUT",
  PROFILE_IMAGE = "PROFILE_IMAGE",
  BLOG_MEDIA = "BLOG_MEDIA",
  OTHER = "OTHER"
}

export enum UploadedDocumentProcessingStatus {
  NOT_STARTED = "NOT_STARTED",
  PENDING = "PENDING",
  READY = "READY",
  READY_WITH_WARNINGS = "READY_WITH_WARNINGS",
  OCR_REQUIRED = "OCR_REQUIRED",
  LOW_CONFIDENCE_EXTRACTION = "LOW_CONFIDENCE_EXTRACTION",
  FAILED = "FAILED",
  UNSUPPORTED = "UNSUPPORTED"
}

export enum ChatRole {
  USER = "USER",
  ASSISTANT = "ASSISTANT",
  SYSTEM = "SYSTEM"
}

export enum QuizQuestionType {
  OBJECTIVE = "OBJECTIVE",
  THEORY = "THEORY",
  TRUE_FALSE = "TRUE_FALSE",
  FILL_IN_THE_BLANK = "FILL_IN_THE_BLANK"
}

export enum Difficulty {
  EASY = "EASY",
  MEDIUM = "MEDIUM",
  HARD = "HARD",
  MIXED = "MIXED"
}

export enum BillingInterval {
  MONTHLY = "MONTHLY",
  TERMLY = "TERMLY",
  YEARLY = "YEARLY",
  ONE_TIME = "ONE_TIME"
}

export enum PlanTier {
  FREE = "FREE",
  PRO = "PRO",
  PREMIUM = "PREMIUM"
}

export enum SubscriptionStatus {
  TRIALING = "TRIALING",
  ACTIVE = "ACTIVE",
  PAST_DUE = "PAST_DUE",
  CANCELED = "CANCELED",
  EXPIRED = "EXPIRED"
}

export enum PaymentStatus {
  PENDING = "PENDING",
  SUCCESSFUL = "SUCCESSFUL",
  FAILED = "FAILED",
  REFUNDED = "REFUNDED",
  CANCELED = "CANCELED"
}

export enum PaymentProvider {
  PAYSTACK = "PAYSTACK",
  FLUTTERWAVE = "FLUTTERWAVE",
  STRIPE = "STRIPE",
  MANUAL = "MANUAL"
}

export enum PaymentMethod {
  CARD = "CARD",
  BANK_TRANSFER = "BANK_TRANSFER",
  USSD = "USSD",
  WALLET = "WALLET",
  CASH = "CASH",
  OTHER = "OTHER"
}

export enum AuditAction {
  CREATE = "CREATE",
  UPDATE = "UPDATE",
  DELETE = "DELETE",
  LOGIN = "LOGIN",
  LOGOUT = "LOGOUT",
  APPROVE = "APPROVE",
  REJECT = "REJECT",
  PUBLISH = "PUBLISH",
  ARCHIVE = "ARCHIVE",
  RESTORE = "RESTORE",
  EXPORT = "EXPORT",
  OTHER = "OTHER"
}

export enum BadgeKind {
  VERIFIED_CONTRIBUTOR = "VERIFIED_CONTRIBUTOR",
  TOP_UPLOADER = "TOP_UPLOADER",
  CAMPUS_HELPER = "CAMPUS_HELPER",
  EARLY_SUPPORTER = "EARLY_SUPPORTER",
  MODERATOR = "MODERATOR",
  CUSTOM = "CUSTOM"
}

export enum SavedItemType {
  RESOURCE = "RESOURCE",
  BLOG_POST = "BLOG_POST",
  TOOL_RESULT = "TOOL_RESULT",
  UPDATE = "UPDATE",
  EXTERNAL = "EXTERNAL"
}

export enum InstitutionType {
  UNIVERSITY = "UNIVERSITY",
  POLYTECHNIC = "POLYTECHNIC",
  COLLEGE_OF_EDUCATION = "COLLEGE_OF_EDUCATION"
}

export enum InstitutionOwnership {
  FEDERAL = "FEDERAL",
  STATE = "STATE",
  PRIVATE = "PRIVATE"
}

export enum InstitutionRegulator {
  NUC = "NUC",
  NBTE = "NBTE",
  NCCE = "NCCE",
  OTHER = "OTHER"
}

export interface User {
  id: String;
  clerkId: String;
  email: String;
  firstName?: String;
  lastName?: String;
  username?: String;
  imageUrl?: String;
  phone?: String;
  role: UserRole;
  status: UserStatus;
  emailVerified: boolean;
  lastSignInAt?: Date | string;
  onboardingDone: boolean;
  metadata?: any;
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt?: Date | string;
  studentProfile?: StudentProfile;
  authoredResources: Resource[];
  verifiedResources: Resource[];
  resourceSubmissions: ResourceSubmission[];
  reviewedSubmissions: ResourceSubmission[];
  resourceBookmarks: ResourceBookmark[];
  postBookmarks: PostBookmark[];
  resourceDownloads: ResourceDownload[];
  resourceViews: ResourceView[];
  resourceNotInterested: ResourceNotInterested[];
  blogPosts: BlogPost[];
  updates: Update[];
  updateReads: UpdateRead[];
  notifications: Notification[];
  adminMessagesCreated: AdminMessage[];
  adminMessageDeliveries: AdminMessageRecipient[];
  verificationRequests: Verification[];
  reviewedVerifications: Verification[];
  toolSessions: ToolSession[];
  uploadedDocuments: UploadedDocument[];
  gpaSessions: GpaSession[];
  timetables: Timetable[];
  subscriptions: Subscription[];
  payments: Payment[];
  auditLogs: AuditLog[];
  following: Follow[];
  followers: Follow[];
  userBadges: UserBadge[];
  savedItems: SavedItem[];
  resourceReports: ResourceReport[];
  reviewedReports: ResourceReport[];
}

export interface Institution {
  id: String;
  name: String;
  slug: String;
  shortName?: String;
  code?: String;
  type: InstitutionType;
  ownership: InstitutionOwnership;
  regulator?: InstitutionRegulator;
  country: String;
  state?: String;
  stateCode?: String;
  city?: String;
  website?: String;
  logoUrl?: String;
  description?: String;
  isActive: boolean;
  isVerified: boolean;
  source?: String;
  sourceUrl?: String;
  metadata?: any;
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt?: Date | string;
  studentProfiles: StudentProfile[];
  faculties: Faculty[];
  departments: Department[];
  academicLevels: AcademicLevel[];
  academicTerms: AcademicTerm[];
  courses: Course[];
  resources: Resource[];
  submissions: ResourceSubmission[];
  pastQuestions: PastQuestionMeta[];
  blogPosts: BlogPost[];
  updates: Update[];
  adminMessages: AdminMessage[];
  badges: ContributorBadge[];
  verifications: Verification[];
}

export interface StudentProfile {
  id: String;
  userId: String;
  universityId: String;
  matricNumber: String;
  facultyId?: String;
  departmentId?: String;
  levelId?: String;
  currentTermId?: String;
  semester?: number;
  admissionYear?: number;
  graduationYear?: number;
  status: StudentStatus;
  bio?: String;
  publicProfile: boolean;
  privateMetadata?: any;
  createdAt: Date | string;
  updatedAt: Date | string;
  user: User;
  university: Institution;
  faculty?: Faculty;
  department?: Department;
  level?: AcademicLevel;
  currentTerm?: AcademicTerm;
  courseEnrollments: CourseEnrollment[];
  verifications: Verification[];
}

export interface Faculty {
  id: String;
  universityId: String;
  code: String;
  name: String;
  description?: String;
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt?: Date | string;
  university: Institution;
  departments: Department[];
  studentProfiles: StudentProfile[];
  courses: Course[];
}

export interface Department {
  id: String;
  universityId: String;
  facultyId: String;
  code: String;
  name: String;
  description?: String;
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt?: Date | string;
  university: Institution;
  faculty: Faculty;
  studentProfiles: StudentProfile[];
  courses: Course[];
}

export interface AcademicLevel {
  id: String;
  universityId: String;
  code: String;
  name: String;
  rank: number;
  createdAt: Date | string;
  updatedAt: Date | string;
  university: Institution;
  studentProfiles: StudentProfile[];
  courses: Course[];
}

export interface AcademicTerm {
  id: String;
  universityId: String;
  name: String;
  session: String;
  semester: number;
  startsAt?: Date | string;
  endsAt?: Date | string;
  isCurrent: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
  university: Institution;
  studentProfiles: StudentProfile[];
  courseEnrollments: CourseEnrollment[];
  resources: Resource[];
  submissions: ResourceSubmission[];
  gpaSessions: GpaSession[];
  timetables: Timetable[];
}

export interface Course {
  id: String;
  universityId: String;
  facultyId?: String;
  departmentId?: String;
  levelId?: String;
  code: String;
  title: String;
  description?: String;
  creditUnits?: number;
  semester?: number;
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt?: Date | string;
  university: Institution;
  faculty?: Faculty;
  department?: Department;
  level?: AcademicLevel;
  enrollments: CourseEnrollment[];
  resources: Resource[];
  submissions: ResourceSubmission[];
  blogPosts: BlogPost[];
  gpaCourses: GpaCourse[];
  timetableEntries: TimetableEntry[];
}

export interface CourseEnrollment {
  id: String;
  studentProfileId: String;
  courseId: String;
  termId?: String;
  status: EnrollmentStatus;
  progressPercent: number;
  createdAt: Date | string;
  updatedAt: Date | string;
  studentProfile: StudentProfile;
  course: Course;
  term?: AcademicTerm;
}

export interface UploadedDocument {
  id: String;
  ownerId?: String;
  purpose: UploadedDocumentPurpose;
  fileName: String;
  fileKey: String;
  url?: String;
  mimeType?: String;
  sizeBytes?: number;
  checksum?: String;
  processingStatus: UploadedDocumentProcessingStatus;
  processingError?: String;
  processedAt?: Date | string;
  metadata?: any;
  createdAt: Date | string;
  deletedAt?: Date | string;
  owner?: User;
  chunks: UploadedDocumentChunk[];
  sections: UploadedDocumentSection[];
  summaries: UploadedDocumentSummary[];
  resourceFiles: ResourceFile[];
  submissionFiles: ResourceSubmissionFile[];
  toolSessions: ToolSession[];
  verifications: Verification[];
}

export interface UploadedDocumentChunk {
  id: String;
  uploadedDocumentId: String;
  sectionId?: String;
  chunkIndex: number;
  pageStart?: number;
  pageEnd?: number;
  text: String;
  tokenCount?: number;
  contentPreview?: String;
  previousChunkId?: String;
  nextChunkId?: String;
  metadata?: any;
  chunkHash?: String;
  heading?: String;
  headingPath: String[];
  sectionNumber?: String;
  embeddingModel?: String;
  embeddingVersion?: String;
  embedding?: any;
  createdAt: Date | string;
  uploadedDocument: UploadedDocument;
  section?: UploadedDocumentSection;
}

export interface UploadedDocumentSection {
  id: String;
  uploadedDocumentId: String;
  parentSectionId?: String;
  level: number;
  title: String;
  headingPath: String[];
  pageStart?: number;
  pageEnd?: number;
  sortOrder: number;
  confidence?: number;
  metadata?: any;
  createdAt: Date | string;
  uploadedDocument: UploadedDocument;
  parentSection?: UploadedDocumentSection;
  childSections: UploadedDocumentSection[];
  chunks: UploadedDocumentChunk[];
  uploadedDocumentSummaries: UploadedDocumentSummary[];
}

export interface UploadedDocumentSummary {
  id: String;
  uploadedDocumentId: String;
  sectionId?: String;
  kind: String;
  title?: String;
  summary: String;
  keyPoints: String[];
  tokenCount?: number;
  model?: String;
  sourceVersion?: String;
  createdAt: Date | string;
  updatedAt: Date | string;
  uploadedDocument: UploadedDocument;
  section?: UploadedDocumentSection;
}

export interface Resource {
  id: String;
  universityId: String;
  courseId?: String;
  termId?: String;
  authorId?: String;
  verifiedById?: String;
  title: String;
  slug: String;
  description?: String;
  type: ResourceType;
  status: ResourceStatus;
  visibility: ResourceVisibility;
  tags: String[];
  sourceName?: String;
  sourceUrl?: String;
  publishedAt?: Date | string;
  verifiedAt?: Date | string;
  rejectedReason?: String;
  viewCount: number;
  downloadCount: number;
  bookmarkCount: number;
  commentCount: number;
  reactionCount: number;
  repostCount: number;
  metadata?: any;
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt?: Date | string;
  university: Institution;
  course?: Course;
  term?: AcademicTerm;
  author?: User;
  verifiedBy?: User;
  files: ResourceFile[];
  pastQuestion?: PastQuestionMeta;
  bookmarks: ResourceBookmark[];
  postBookmarks: PostBookmark[];
  downloads: ResourceDownload[];
  views: ResourceView[];
  notInterestedUsers: ResourceNotInterested[];
  moderationLogs: ResourceModerationEvent[];
  savedItems: SavedItem[];
  reports: ResourceReport[];
}

export interface ResourceNotInterested {
  id: String;
  userId: String;
  resourceId: String;
  createdAt: Date | string;
  user: User;
  resource: Resource;
}

export interface ResourceFile {
  id: String;
  resourceId: String;
  uploadedDocumentId?: String;
  label?: String;
  fileName: String;
  fileKey: String;
  url?: String;
  mimeType?: String;
  sizeBytes?: number;
  pageCount?: number;
  sortOrder: number;
  createdAt: Date | string;
  resource: Resource;
  uploadedDocument?: UploadedDocument;
}

export interface PastQuestionMeta {
  id: String;
  resourceId: String;
  universityId: String;
  examType: ExamType;
  examYear?: number;
  institutionName?: String;
  department?: String;
  level?: String;
  semester?: number;
  hasSolutions: boolean;
  questionMode?: String;
  createdAt: Date | string;
  updatedAt: Date | string;
  resource: Resource;
  university: Institution;
}

export interface ResourceSubmission {
  id: String;
  universityId: String;
  submitterId: String;
  reviewedById?: String;
  courseId?: String;
  termId?: String;
  title: String;
  description?: String;
  type: ResourceType;
  status: SubmissionStatus;
  tags: String[];
  reviewerNote?: String;
  reviewedAt?: Date | string;
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt?: Date | string;
  university: Institution;
  submitter: User;
  reviewedBy?: User;
  course?: Course;
  term?: AcademicTerm;
  files: ResourceSubmissionFile[];
}

export interface ResourceSubmissionFile {
  id: String;
  submissionId: String;
  uploadedDocumentId?: String;
  fileName: String;
  fileKey: String;
  url?: String;
  mimeType?: String;
  sizeBytes?: number;
  sortOrder: number;
  createdAt: Date | string;
  submission: ResourceSubmission;
  uploadedDocument?: UploadedDocument;
}

export interface ResourceModerationEvent {
  id: String;
  resourceId: String;
  actorId?: String;
  action: ModerationAction;
  note?: String;
  metadata?: any;
  createdAt: Date | string;
  resource: Resource;
}

export interface ResourceReport {
  id: String;
  resourceId: String;
  reporterId: String;
  reviewedById?: String;
  reason: ResourceReportReason;
  note?: String;
  status: ResourceReportStatus;
  resolutionNote?: String;
  metadata?: any;
  createdAt: Date | string;
  updatedAt: Date | string;
  reviewedAt?: Date | string;
  resource: Resource;
  reporter: User;
  reviewedBy?: User;
}

export interface ResourceBookmark {
  id: String;
  userId: String;
  resourceId: String;
  note?: String;
  createdAt: Date | string;
  user: User;
  resource: Resource;
}

export interface PostBookmark {
  id: String;
  userId: String;
  resourceId: String;
  createdAt: Date | string;
  user: User;
  resource: Resource;
}

export interface ResourceDownload {
  id: String;
  userId: String;
  resourceId: String;
  ipAddress?: String;
  userAgent?: String;
  createdAt: Date | string;
  user: User;
  resource: Resource;
}

export interface ResourceView {
  id: String;
  userId?: String;
  resourceId: String;
  ipAddress?: String;
  userAgent?: String;
  createdAt: Date | string;
  user?: User;
  resource: Resource;
}

export interface BlogCategory {
  id: String;
  name: String;
  slug: String;
  description?: String;
  createdAt: Date | string;
  updatedAt: Date | string;
  posts: BlogPost[];
}

export interface BlogTag {
  id: String;
  name: String;
  slug: String;
  createdAt: Date | string;
  posts: BlogPostTag[];
}

export interface BlogPost {
  id: String;
  universityId?: String;
  authorId?: String;
  categoryId?: String;
  courseId?: String;
  title: String;
  slug: String;
  excerpt?: String;
  content: String;
  coverImageUrl?: String;
  status: ContentStatus;
  featured: boolean;
  publishedAt?: Date | string;
  metadata?: any;
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt?: Date | string;
  university?: Institution;
  author?: User;
  category?: BlogCategory;
  course?: Course;
  tags: BlogPostTag[];
  savedItems: SavedItem[];
}

export interface BlogPostTag {
  postId: String;
  tagId: String;
  post: BlogPost;
  tag: BlogTag;
}

export interface Update {
  id: String;
  universityId?: String;
  authorId?: String;
  title: String;
  body: String;
  type: UpdateType;
  status: ContentStatus;
  targetRole?: UserRole;
  targetScope?: any;
  publishedAt?: Date | string;
  expiresAt?: Date | string;
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt?: Date | string;
  university?: Institution;
  author?: User;
  reads: UpdateRead[];
  savedItems: SavedItem[];
}

export interface UpdateRead {
  id: String;
  updateId: String;
  userId: String;
  readAt: Date | string;
  update: Update;
  user: User;
}

export interface Notification {
  id: String;
  userId: String;
  title: String;
  body?: String;
  type: UpdateType;
  status: NotificationStatus;
  actionUrl?: String;
  metadata?: any;
  readAt?: Date | string;
  createdAt: Date | string;
  user: User;
}

export interface AdminMessage {
  id: String;
  title: String;
  body: String;
  type: AdminMessageType;
  channel: AdminMessageChannel;
  audience: AdminMessageAudience;
  audienceMeta?: any;
  status: AdminMessageStatus;
  actionUrl?: String;
  scheduledFor?: Date | string;
  queuedAt?: Date | string;
  sendingStartedAt?: Date | string;
  sentAt?: Date | string;
  canceledAt?: Date | string;
  failedAt?: Date | string;
  failureReason?: String;
  estimatedRecipientCount: number;
  deliveredCount: number;
  readCount: number;
  emailSentCount: number;
  emailFailedCount: number;
  createdById?: String;
  universityId?: String;
  metadata?: any;
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt?: Date | string;
  createdBy?: User;
  university?: Institution;
  recipients: AdminMessageRecipient[];
}

export interface AdminMessageRecipient {
  id: String;
  messageId: String;
  recipientUserId?: String;
  recipientEmail?: String;
  status: AdminMessageRecipientStatus;
  deliveredAt?: Date | string;
  readAt?: Date | string;
  emailQueuedAt?: Date | string;
  emailSentAt?: Date | string;
  emailFailedAt?: Date | string;
  failureReason?: String;
  metadata?: any;
  createdAt: Date | string;
  updatedAt: Date | string;
  message: AdminMessage;
  recipientUser?: User;
}

export interface Verification {
  id: String;
  userId: String;
  studentProfileId?: String;
  universityId?: String;
  reviewedById?: String;
  documentId?: String;
  type: VerificationType;
  status: VerificationStatus;
  identifier?: String;
  evidence?: any;
  reviewerNote?: String;
  rejectionReason?: String;
  submittedAt: Date | string;
  reviewedAt?: Date | string;
  expiresAt?: Date | string;
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt?: Date | string;
  user: User;
  studentProfile?: StudentProfile;
  university?: Institution;
  reviewedBy?: User;
  document?: UploadedDocument;
}

export interface Follow {
  id: String;
  followerId: String;
  followingId: String;
  createdAt: Date | string;
  follower: User;
  following: User;
}

export interface ContributorBadge {
  id: String;
  universityId?: String;
  slug: String;
  name: String;
  description?: String;
  kind: BadgeKind;
  iconUrl?: String;
  color?: String;
  isActive: boolean;
  criteria?: any;
  createdAt: Date | string;
  updatedAt: Date | string;
  university?: Institution;
  userBadges: UserBadge[];
}

export interface UserBadge {
  id: String;
  userId: String;
  badgeId: String;
  awardedBy?: String;
  reason?: String;
  metadata?: any;
  awardedAt: Date | string;
  user: User;
  badge: ContributorBadge;
}

export interface SavedItem {
  id: String;
  userId: String;
  itemType: SavedItemType;
  resourceId?: String;
  blogPostId?: String;
  updateId?: String;
  toolSessionId?: String;
  externalUrl?: String;
  title?: String;
  note?: String;
  metadata?: any;
  createdAt: Date | string;
  deletedAt?: Date | string;
  user: User;
  resource?: Resource;
  blogPost?: BlogPost;
  update?: Update;
  toolSession?: ToolSession;
}

export interface Tool {
  id: String;
  key: ToolKey;
  name: String;
  description?: String;
  tier: ToolTier;
  isEnabled: boolean;
  config?: any;
  createdAt: Date | string;
  updatedAt: Date | string;
  sessions: ToolSession[];
}

export interface ToolSession {
  id: String;
  userId: String;
  toolId: String;
  uploadedDocumentId?: String;
  title?: String;
  status: ToolSessionStatus;
  isSaved: boolean;
  input?: any;
  output?: any;
  tokenCount?: number;
  errorMessage?: String;
  startedAt?: Date | string;
  completedAt?: Date | string;
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt?: Date | string;
  user: User;
  tool: Tool;
  uploadedDocument?: UploadedDocument;
  aiSummary?: AiSummary;
  pdfChat?: PdfChatSession;
  quiz?: QuizSession;
  flashcardDeck?: FlashcardDeck;
  assignment?: AssignmentAnalysis;
  pastQuestionRun?: PastQuestionSolverSession;
  savedItems: SavedItem[];
}

export interface AiSummary {
  id: String;
  toolSessionId: String;
  sourceTitle?: String;
  summary: String;
  keyPoints: String[];
  actionItems: String[];
  readingMinutes?: number;
  createdAt: Date | string;
  updatedAt: Date | string;
  toolSession: ToolSession;
}

export interface PdfChatSession {
  id: String;
  toolSessionId: String;
  documentTitle?: String;
  pageCount?: number;
  createdAt: Date | string;
  updatedAt: Date | string;
  toolSession: ToolSession;
  messages: PdfChatMessage[];
}

export interface PdfChatMessage {
  id: String;
  pdfChatSessionId: String;
  role: ChatRole;
  content: String;
  citations?: any;
  createdAt: Date | string;
  pdfChatSession: PdfChatSession;
}

export interface QuizSession {
  id: String;
  toolSessionId: String;
  title: String;
  difficulty: Difficulty;
  totalQuestions: number;
  score?: number;
  maxScore?: number;
  completedAt?: Date | string;
  createdAt: Date | string;
  updatedAt: Date | string;
  toolSession: ToolSession;
  questions: QuizQuestion[];
}

export interface QuizQuestion {
  id: String;
  quizSessionId: String;
  type: QuizQuestionType;
  prompt: String;
  options?: any;
  correctAnswer?: String;
  explanation?: String;
  userAnswer?: String;
  isCorrect?: boolean;
  sortOrder: number;
  createdAt: Date | string;
  quizSession: QuizSession;
}

export interface FlashcardDeck {
  id: String;
  toolSessionId: String;
  title: String;
  description?: String;
  createdAt: Date | string;
  updatedAt: Date | string;
  toolSession: ToolSession;
  cards: Flashcard[];
}

export interface Flashcard {
  id: String;
  deckId: String;
  front: String;
  back: String;
  hint?: String;
  sortOrder: number;
  createdAt: Date | string;
  updatedAt: Date | string;
  deck: FlashcardDeck;
}

export interface AssignmentAnalysis {
  id: String;
  toolSessionId: String;
  title?: String;
  rubric?: any;
  feedback: String;
  strengths: String[];
  improvements: String[];
  estimatedGrade?: String;
  createdAt: Date | string;
  updatedAt: Date | string;
  toolSession: ToolSession;
}

export interface PastQuestionSolverSession {
  id: String;
  toolSessionId: String;
  courseCode?: String;
  examYear?: number;
  examType?: ExamType;
  detectedQuestions: number;
  confidence?: number;
  createdAt: Date | string;
  updatedAt: Date | string;
  toolSession: ToolSession;
  answers: PastQuestionAnswer[];
}

export interface PastQuestionAnswer {
  id: String;
  solverSessionId: String;
  type: QuizQuestionType;
  question: String;
  answer: String;
  explanation?: String;
  confidence?: number;
  sortOrder: number;
  createdAt: Date | string;
  solverSession: PastQuestionSolverSession;
}

export interface GpaSession {
  id: String;
  userId: String;
  termId?: String;
  title: String;
  scale: number;
  gpa?: number;
  totalUnits: number;
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt?: Date | string;
  user: User;
  term?: AcademicTerm;
  courses: GpaCourse[];
}

export interface GpaCourse {
  id: String;
  gpaSessionId: String;
  courseId?: String;
  courseCode: String;
  courseTitle?: String;
  creditUnits: number;
  grade: String;
  gradePoint: number;
  sortOrder: number;
  createdAt: Date | string;
  gpaSession: GpaSession;
  course?: Course;
}

export interface Timetable {
  id: String;
  userId: String;
  termId?: String;
  title: String;
  isDefault: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt?: Date | string;
  user: User;
  term?: AcademicTerm;
  entries: TimetableEntry[];
}

export interface TimetableEntry {
  id: String;
  timetableId: String;
  courseId?: String;
  title: String;
  location?: String;
  dayOfWeek: number;
  startsAt: String;
  endsAt: String;
  color?: String;
  notes?: String;
  createdAt: Date | string;
  updatedAt: Date | string;
  timetable: Timetable;
  course?: Course;
}

export interface Plan {
  id: String;
  slug: String;
  name: String;
  tier: PlanTier;
  interval: BillingInterval;
  priceCents: number;
  currency: String;
  features?: any;
  toolLimits?: any;
  isActive: boolean;
  providerPriceId?: String;
  createdAt: Date | string;
  updatedAt: Date | string;
  subscriptions: Subscription[];
  payments: Payment[];
}

export interface Subscription {
  id: String;
  userId: String;
  planId: String;
  status: SubscriptionStatus;
  provider?: PaymentProvider;
  providerCustomerId?: String;
  providerSubscriptionId?: String;
  startedAt: Date | string;
  currentPeriodStart?: Date | string;
  currentPeriodEnd?: Date | string;
  canceledAt?: Date | string;
  createdAt: Date | string;
  updatedAt: Date | string;
  user: User;
  plan: Plan;
  payments: Payment[];
}

export interface Payment {
  id: String;
  userId: String;
  planId?: String;
  subscriptionId?: String;
  provider: PaymentProvider;
  method?: PaymentMethod;
  status: PaymentStatus;
  amountCents: number;
  currency: String;
  reference: String;
  providerRef?: String;
  description?: String;
  metadata?: any;
  paidAt?: Date | string;
  createdAt: Date | string;
  updatedAt: Date | string;
  user: User;
  plan?: Plan;
  subscription?: Subscription;
  invoice?: Invoice;
  refunds: Refund[];
}

export interface Invoice {
  id: String;
  paymentId: String;
  invoiceNo: String;
  issuedAt: Date | string;
  dueAt?: Date | string;
  pdfUrl?: String;
  metadata?: any;
  createdAt: Date | string;
  payment: Payment;
}

export interface Refund {
  id: String;
  paymentId: String;
  status: PaymentStatus;
  amountCents: number;
  reason?: String;
  providerRef?: String;
  createdAt: Date | string;
  updatedAt: Date | string;
  payment: Payment;
}

export interface AuditLog {
  id: String;
  actorId?: String;
  action: AuditAction;
  entityType: String;
  entityId?: String;
  before?: any;
  after?: any;
  ipAddress?: String;
  userAgent?: String;
  createdAt: Date | string;
  actor?: User;
}

export interface SystemSetting {
  id: String;
  key: String;
  value: any;
  description?: String;
  isPublic: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface WebhookEvent {
  id: String;
  provider: String;
  eventType: String;
  externalId?: String;
  payload: any;
  processedAt?: Date | string;
  error?: String;
  createdAt: Date | string;
}

