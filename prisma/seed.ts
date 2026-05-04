import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import {
  AcademicLevel,
  AcademicTerm,
  AuditAction,
  BillingInterval,
  BlogCategory,
  BlogPost,
  BlogTag,
  ChatRole,
  ContentStatus,
  Course,
  Department,
  Difficulty,
  EnrollmentStatus,
  ExamType,
  Faculty,
  ModerationAction,
  NotificationStatus,
  PaymentMethod,
  PaymentProvider,
  PaymentStatus,
  Plan,
  PlanTier,
  PrismaClient,
  QuizQuestionType,
  Resource,
  ResourceStatus,
  ResourceType,
  ResourceVisibility,
  StudentProfile,
  SubmissionStatus,
  SubscriptionStatus,
  Tool,
  ToolKey,
  ToolSession,
  ToolSessionStatus,
  ToolTier,
  Update,
  UpdateType,
  UploadedDocument,
  UploadedDocumentPurpose,
  User,
  UserRole,
  UserStatus,
  WebhookEvent,
} from "../app/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required to run the Prisma seed.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const institution = "University of Lagos";
const baseDate = new Date("2026-01-12T09:00:00.000Z");

function daysFromBase(days: number) {
  const date = new Date(baseDate);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function docKey(section: string, fileName: string) {
  return `seed/${section}/${slugify(fileName)}`;
}

function publicFileUrl(section: string, fileName: string) {
  return `https://cdn.studora.com.ng/${docKey(section, fileName)}`;
}

function pick<T>(items: readonly T[], index: number) {
  return items[index % items.length];
}

function matric(index: number, departmentCode: string) {
  return `UNILAG/${String(2021 + (index % 4)).slice(2)}/${departmentCode}/${String(index + 1).padStart(4, "0")}`;
}

const facultySeeds = [
  {
    code: "SCI",
    name: "Faculty of Science",
    description: "Natural, computational, and laboratory science programmes.",
  },
  {
    code: "ENG",
    name: "Faculty of Engineering",
    description: "Engineering design, systems, and applied technology programmes.",
  },
  {
    code: "MGT",
    name: "Faculty of Management Sciences",
    description: "Business, accounting, finance, and organizational programmes.",
  },
  {
    code: "ART",
    name: "Faculty of Arts",
    description: "Language, literature, history, and creative humanities programmes.",
  },
  {
    code: "EDU",
    name: "Faculty of Education",
    description: "Teacher education, curriculum studies, and educational leadership.",
  },
] as const;

const departmentSeeds = [
  { facultyCode: "SCI", code: "CSC", name: "Computer Science" },
  { facultyCode: "SCI", code: "MTH", name: "Mathematics" },
  { facultyCode: "SCI", code: "PHY", name: "Physics" },
  { facultyCode: "ENG", code: "EEE", name: "Electrical and Electronics Engineering" },
  { facultyCode: "ENG", code: "CVE", name: "Civil and Environmental Engineering" },
  { facultyCode: "MGT", code: "ACC", name: "Accounting" },
  { facultyCode: "MGT", code: "BUS", name: "Business Administration" },
  { facultyCode: "ART", code: "ENG-LIT", name: "English and Literary Studies" },
  { facultyCode: "ART", code: "HIS", name: "History and Strategic Studies" },
  { facultyCode: "EDU", code: "EDM", name: "Educational Management" },
] as const;

const levelSeeds = [
  { code: "100", name: "100 Level", rank: 1 },
  { code: "200", name: "200 Level", rank: 2 },
  { code: "300", name: "300 Level", rank: 3 },
  { code: "400", name: "400 Level", rank: 4 },
  { code: "500", name: "500 Level", rank: 5 },
] as const;

const termSeeds = [
  { name: "2024/2025 First Semester", session: "2024/2025", semester: 1, startsAt: "2025-01-13", endsAt: "2025-05-09", isCurrent: false },
  { name: "2024/2025 Second Semester", session: "2024/2025", semester: 2, startsAt: "2025-06-02", endsAt: "2025-09-26", isCurrent: false },
  { name: "2025/2026 First Semester", session: "2025/2026", semester: 1, startsAt: "2026-01-12", endsAt: "2026-05-08", isCurrent: true },
  { name: "2025/2026 Second Semester", session: "2025/2026", semester: 2, startsAt: "2026-06-01", endsAt: "2026-09-25", isCurrent: false },
  { name: "2026/2027 First Semester", session: "2026/2027", semester: 1, startsAt: "2027-01-11", endsAt: "2027-05-07", isCurrent: false },
] as const;

const courseSeeds = [
  ["CSC101", "Introduction to Computer Science", "CSC", "100", 3, 1],
  ["CSC201", "Data Structures and Algorithms", "CSC", "200", 3, 1],
  ["CSC305", "Database Management Systems", "CSC", "300", 3, 1],
  ["CSC407", "Software Engineering", "CSC", "400", 3, 2],
  ["MTH101", "Elementary Mathematics I", "MTH", "100", 3, 1],
  ["MTH202", "Linear Algebra", "MTH", "200", 3, 2],
  ["PHY101", "General Physics I", "PHY", "100", 3, 1],
  ["EEE201", "Circuit Theory", "EEE", "200", 3, 1],
  ["EEE302", "Signals and Systems", "EEE", "300", 3, 2],
  ["CVE301", "Structural Analysis", "CVE", "300", 3, 1],
  ["ACC201", "Financial Accounting", "ACC", "200", 3, 1],
  ["BUS301", "Operations Management", "BUS", "300", 3, 2],
  ["ENG205", "African Literature", "ENG-LIT", "200", 2, 1],
  ["HIS304", "Nigeria Since Independence", "HIS", "300", 2, 2],
  ["EDM401", "School Administration", "EDM", "400", 3, 1],
] as const;

const adminSeeds = [
  ["seed_admin_001", "admin@studora.com.ng", "Adaeze", "Okonkwo", "adaeze.admin"],
  ["seed_admin_002", "content@studora.com.ng", "Tunde", "Adebayo", "tunde.content"],
] as const;

const studentSeeds = [
  ["Chinedu", "Nwosu", "c.nwosu@students.unilag.edu.ng", "CSC"],
  ["Aisha", "Bello", "a.bello@students.unilag.edu.ng", "CSC"],
  ["Kemi", "Adeyemi", "k.adeyemi@students.unilag.edu.ng", "MTH"],
  ["Ifeanyi", "Okafor", "i.okafor@students.unilag.edu.ng", "PHY"],
  ["Mariam", "Abubakar", "m.abubakar@students.unilag.edu.ng", "EEE"],
  ["Daniel", "Etim", "d.etim@students.unilag.edu.ng", "CVE"],
  ["Zainab", "Usman", "z.usman@students.unilag.edu.ng", "ACC"],
  ["Favour", "Ogunleye", "f.ogunleye@students.unilag.edu.ng", "BUS"],
  ["Nneka", "Eze", "n.eze@students.unilag.edu.ng", "ENG-LIT"],
  ["Sodiq", "Balogun", "s.balogun@students.unilag.edu.ng", "HIS"],
  ["Blessing", "Udo", "b.udo@students.unilag.edu.ng", "EDM"],
  ["Emeka", "Obi", "e.obi@students.unilag.edu.ng", "CSC"],
  ["Halima", "Sani", "h.sani@students.unilag.edu.ng", "MTH"],
  ["Tolani", "Fashola", "t.fashola@students.unilag.edu.ng", "PHY"],
  ["Samuel", "Akinola", "s.akinola@students.unilag.edu.ng", "EEE"],
  ["Ngozi", "Ibrahim", "n.ibrahim@students.unilag.edu.ng", "CVE"],
  ["Ridwan", "Lawal", "r.lawal@students.unilag.edu.ng", "ACC"],
  ["Chioma", "Anyanwu", "c.anyanwu@students.unilag.edu.ng", "BUS"],
  ["Peter", "Ekanem", "p.ekanem@students.unilag.edu.ng", "ENG-LIT"],
  ["Aminat", "Salami", "a.salami@students.unilag.edu.ng", "HIS"],
  ["David", "Ojo", "d.ojo@students.unilag.edu.ng", "EDM"],
  ["Ruth", "Nnamdi", "r.nnamdi@students.unilag.edu.ng", "CSC"],
  ["Yusuf", "Garba", "y.garba@students.unilag.edu.ng", "EEE"],
  ["Esther", "Olowu", "e.olowu@students.unilag.edu.ng", "ACC"],
] as const;

const toolsSeed = [
  [ToolKey.AI_NOTE_SUMMARIZER, "AI Note Summarizer", ToolTier.FREE],
  [ToolKey.PDF_CHAT, "PDF Chat", ToolTier.PRO],
  [ToolKey.QUIZ_GENERATOR, "Quiz Generator", ToolTier.FREE],
  [ToolKey.GPA_CALCULATOR, "GPA Calculator", ToolTier.FREE],
  [ToolKey.TIMETABLE_PLANNER, "Timetable Planner", ToolTier.FREE],
  [ToolKey.FLASHCARD_GENERATOR, "Flashcard Generator", ToolTier.FREE],
  [ToolKey.ASSIGNMENT_ANALYZER, "Assignment Analyzer", ToolTier.PRO],
  [ToolKey.PAST_QUESTIONS_SOLVER, "Past Questions Solver", ToolTier.PRO],
] as const;

async function clearSeededChildData() {
  const seedUsers = await prisma.user.findMany({
    where: { clerkId: { startsWith: "seed_" } },
    select: { id: true },
  });
  const userIds = seedUsers.map((user) => user.id);
  const seedResources = await prisma.resource.findMany({
    where: { slug: { startsWith: "seed-" } },
    select: { id: true },
  });
  const resourceIds = seedResources.map((resource) => resource.id);
  const seedSubmissions = await prisma.resourceSubmission.findMany({
    where: { title: { startsWith: "[Seed]" } },
    select: { id: true },
  });
  const submissionIds = seedSubmissions.map((submission) => submission.id);
  const seedPosts = await prisma.blogPost.findMany({
    where: { slug: { startsWith: "seed-" } },
    select: { id: true },
  });
  const postIds = seedPosts.map((post) => post.id);
  const seedUpdates = await prisma.update.findMany({
    where: { title: { startsWith: "[Seed]" } },
    select: { id: true },
  });
  const updateIds = seedUpdates.map((update) => update.id);
  const seedToolSessions = await prisma.toolSession.findMany({
    where: { title: { startsWith: "[Seed]" } },
    select: { id: true },
  });
  const toolSessionIds = seedToolSessions.map((session) => session.id);
  const seedGpaSessions = await prisma.gpaSession.findMany({
    where: { title: { startsWith: "[Seed]" } },
    select: { id: true },
  });
  const gpaSessionIds = seedGpaSessions.map((session) => session.id);
  const seedTimetables = await prisma.timetable.findMany({
    where: { title: { startsWith: "[Seed]" } },
    select: { id: true },
  });
  const timetableIds = seedTimetables.map((timetable) => timetable.id);
  const seedPayments = await prisma.payment.findMany({
    where: { reference: { startsWith: "SEED-PAYSTACK-" } },
    select: { id: true },
  });
  const paymentIds = seedPayments.map((payment) => payment.id);

  await prisma.pastQuestionAnswer.deleteMany({ where: { solverSession: { toolSessionId: { in: toolSessionIds } } } });
  await prisma.pastQuestionSolverSession.deleteMany({ where: { toolSessionId: { in: toolSessionIds } } });
  await prisma.assignmentAnalysis.deleteMany({ where: { toolSessionId: { in: toolSessionIds } } });
  await prisma.flashcard.deleteMany({ where: { deck: { toolSessionId: { in: toolSessionIds } } } });
  await prisma.flashcardDeck.deleteMany({ where: { toolSessionId: { in: toolSessionIds } } });
  await prisma.quizQuestion.deleteMany({ where: { quizSession: { toolSessionId: { in: toolSessionIds } } } });
  await prisma.quizSession.deleteMany({ where: { toolSessionId: { in: toolSessionIds } } });
  await prisma.pdfChatMessage.deleteMany({ where: { pdfChatSession: { toolSessionId: { in: toolSessionIds } } } });
  await prisma.pdfChatSession.deleteMany({ where: { toolSessionId: { in: toolSessionIds } } });
  await prisma.aiSummary.deleteMany({ where: { toolSessionId: { in: toolSessionIds } } });
  await prisma.toolSession.deleteMany({ where: { id: { in: toolSessionIds } } });
  await prisma.timetableEntry.deleteMany({ where: { timetableId: { in: timetableIds } } });
  await prisma.timetable.deleteMany({ where: { id: { in: timetableIds } } });
  await prisma.gpaCourse.deleteMany({ where: { gpaSessionId: { in: gpaSessionIds } } });
  await prisma.gpaSession.deleteMany({ where: { id: { in: gpaSessionIds } } });
  await prisma.refund.deleteMany({ where: { paymentId: { in: paymentIds } } });
  await prisma.invoice.deleteMany({ where: { paymentId: { in: paymentIds } } });
  await prisma.payment.deleteMany({ where: { id: { in: paymentIds } } });
  await prisma.subscription.deleteMany({ where: { providerSubscriptionId: { startsWith: "seed_sub_" } } });
  await prisma.notification.deleteMany({ where: { userId: { in: userIds }, metadata: { path: ["seed"], equals: true } } });
  await prisma.updateRead.deleteMany({ where: { updateId: { in: updateIds } } });
  await prisma.update.deleteMany({ where: { id: { in: updateIds } } });
  await prisma.blogPostTag.deleteMany({ where: { postId: { in: postIds } } });
  await prisma.blogPost.deleteMany({ where: { id: { in: postIds } } });
  await prisma.resourceModerationEvent.deleteMany({ where: { resourceId: { in: resourceIds } } });
  await prisma.resourceBookmark.deleteMany({ where: { resourceId: { in: resourceIds } } });
  await prisma.resourceDownload.deleteMany({ where: { resourceId: { in: resourceIds } } });
  await prisma.resourceView.deleteMany({ where: { resourceId: { in: resourceIds } } });
  await prisma.pastQuestionMeta.deleteMany({ where: { resourceId: { in: resourceIds } } });
  await prisma.resourceFile.deleteMany({ where: { resourceId: { in: resourceIds } } });
  await prisma.resource.deleteMany({ where: { id: { in: resourceIds } } });
  await prisma.resourceSubmissionFile.deleteMany({ where: { submissionId: { in: submissionIds } } });
  await prisma.resourceSubmission.deleteMany({ where: { id: { in: submissionIds } } });
  await prisma.courseEnrollment.deleteMany({ where: { studentProfile: { userId: { in: userIds } } } });
  await prisma.uploadedDocument.deleteMany({ where: { fileKey: { startsWith: "seed/" } } });
  await prisma.auditLog.deleteMany({ where: { entityId: { startsWith: "seed:" } } });
  await prisma.webhookEvent.deleteMany({ where: { provider: "paystack", externalId: { startsWith: "seed_" } } });
}

async function seedAcademicStructure() {
  const faculties = new Map<string, Faculty>();
  const departments = new Map<string, Department>();
  const levels = new Map<string, AcademicLevel>();
  const terms = new Map<string, AcademicTerm>();
  const courses = new Map<string, Course>();

  for (const faculty of facultySeeds) {
    faculties.set(
      faculty.code,
      await prisma.faculty.upsert({
        where: { code: faculty.code },
        create: faculty,
        update: { name: faculty.name, description: faculty.description, isActive: true, deletedAt: null },
      }),
    );
  }

  for (const department of departmentSeeds) {
    const faculty = faculties.get(department.facultyCode);
    if (!faculty) throw new Error(`Missing faculty ${department.facultyCode}`);
    departments.set(
      department.code,
      await prisma.department.upsert({
        where: { code: department.code },
        create: {
          code: department.code,
          name: department.name,
          description: `${department.name} at ${institution}.`,
          facultyId: faculty.id,
        },
        update: {
          name: department.name,
          description: `${department.name} at ${institution}.`,
          facultyId: faculty.id,
          isActive: true,
          deletedAt: null,
        },
      }),
    );
  }

  for (const level of levelSeeds) {
    levels.set(
      level.code,
      await prisma.academicLevel.upsert({
        where: { code: level.code },
        create: level,
        update: { name: level.name, rank: level.rank },
      }),
    );
  }

  await prisma.academicTerm.updateMany({ data: { isCurrent: false } });
  for (const term of termSeeds) {
    terms.set(
      `${term.session}-${term.semester}`,
      await prisma.academicTerm.upsert({
        where: { session_semester: { session: term.session, semester: term.semester } },
        create: {
          ...term,
          startsAt: new Date(`${term.startsAt}T08:00:00.000Z`),
          endsAt: new Date(`${term.endsAt}T17:00:00.000Z`),
        },
        update: {
          name: term.name,
          startsAt: new Date(`${term.startsAt}T08:00:00.000Z`),
          endsAt: new Date(`${term.endsAt}T17:00:00.000Z`),
          isCurrent: term.isCurrent,
        },
      }),
    );
  }

  for (const [code, title, departmentCode, levelCode, creditUnits, semester] of courseSeeds) {
    const department = departments.get(departmentCode);
    const level = levels.get(levelCode);
    if (!department || !level) throw new Error(`Missing relation for course ${code}`);
    courses.set(
      code,
      await prisma.course.upsert({
        where: { code },
        create: {
          code,
          title,
          description: `${title} for ${department.name} students at ${institution}.`,
          creditUnits,
          semester,
          facultyId: department.facultyId,
          departmentId: department.id,
          levelId: level.id,
        },
        update: {
          title,
          description: `${title} for ${department.name} students at ${institution}.`,
          creditUnits,
          semester,
          facultyId: department.facultyId,
          departmentId: department.id,
          levelId: level.id,
          isActive: true,
          deletedAt: null,
        },
      }),
    );
  }

  return { faculties, departments, levels, terms, courses };
}

async function seedUsers(context: Awaited<ReturnType<typeof seedAcademicStructure>>) {
  const users = new Map<string, User>();
  const profiles = new Map<string, StudentProfile>();
  const currentTerm = context.terms.get("2025/2026-1");

  for (const [clerkId, email, firstName, lastName, username] of adminSeeds) {
    const user = await prisma.user.upsert({
      where: { clerkId },
      create: {
        clerkId,
        email,
        firstName,
        lastName,
        username,
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        emailVerified: true,
        onboardingDone: true,
        lastSignInAt: daysFromBase(-2),
        metadata: { seed: true, campus: "Akoka", permissions: ["content:moderate", "billing:read"] },
      },
      update: {
        email,
        firstName,
        lastName,
        username,
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        emailVerified: true,
        onboardingDone: true,
        deletedAt: null,
        metadata: { seed: true, campus: "Akoka", permissions: ["content:moderate", "billing:read"] },
      },
    });
    users.set(clerkId, user);
  }

  for (const [index, [firstName, lastName, email, departmentCode]] of studentSeeds.entries()) {
    const department = context.departments.get(departmentCode);
    const faculty = department ? Array.from(context.faculties.values()).find((item) => item.id === department.facultyId) : null;
    const level = context.levels.get(pick(levelSeeds, index).code);
    if (!department || !faculty || !level || !currentTerm) throw new Error(`Missing student relation for ${email}`);

    const clerkId = `seed_student_${String(index + 1).padStart(3, "0")}`;
    const username = `${slugify(firstName)}.${slugify(lastName)}${index + 1}`;
    const user = await prisma.user.upsert({
      where: { clerkId },
      create: {
        clerkId,
        email,
        firstName,
        lastName,
        username,
        phone: `+23480${String(30000000 + index * 31729).padStart(8, "0")}`,
        role: UserRole.STUDENT,
        status: UserStatus.ACTIVE,
        emailVerified: true,
        onboardingDone: true,
        lastSignInAt: daysFromBase(-index),
        metadata: { seed: true, campus: "Akoka", hostel: pick(["Moremi Hall", "Jaja Hall", "Sodeinde Hall", "Makama Hall"], index) },
      },
      update: {
        email,
        firstName,
        lastName,
        username,
        role: UserRole.STUDENT,
        status: UserStatus.ACTIVE,
        emailVerified: true,
        onboardingDone: true,
        deletedAt: null,
      },
    });

    users.set(clerkId, user);
    profiles.set(
      clerkId,
      await prisma.studentProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          matricNumber: matric(index, departmentCode),
          facultyId: faculty.id,
          departmentId: department.id,
          levelId: level.id,
          currentTermId: currentTerm.id,
          semester: currentTerm.semester,
          admissionYear: 2021 + (index % 4),
          graduationYear: 2025 + (index % 4),
          bio: `${firstName} studies ${department.name} and uses Studora for notes, past questions, and study planning.`,
          publicProfile: index % 3 === 0,
          privateMetadata: { seed: true, adviser: pick(["Dr. Ogundipe", "Dr. Nwachukwu", "Prof. Musa"], index) },
        },
        update: {
          matricNumber: matric(index, departmentCode),
          facultyId: faculty.id,
          departmentId: department.id,
          levelId: level.id,
          currentTermId: currentTerm.id,
          semester: currentTerm.semester,
          bio: `${firstName} studies ${department.name} and uses Studora for notes, past questions, and study planning.`,
        },
      }),
    );
  }

  return { users, profiles, admins: Array.from(users.values()).filter((user) => user.role === UserRole.ADMIN), students: Array.from(users.values()).filter((user) => user.role === UserRole.STUDENT) };
}

async function seedEnrollments(context: Awaited<ReturnType<typeof seedAcademicStructure>>, userContext: Awaited<ReturnType<typeof seedUsers>>) {
  const currentTerm = context.terms.get("2025/2026-1");
  if (!currentTerm) throw new Error("Missing current term");
  const courses = Array.from(context.courses.values());
  const profileList = Array.from(userContext.profiles.values());

  for (const [index, profile] of profileList.entries()) {
    const matchedCourses = courses.filter((course) => course.departmentId === profile.departmentId || index % 5 === 0).slice(0, 5);
    for (const [courseIndex, course] of matchedCourses.entries()) {
      await prisma.courseEnrollment.upsert({
        where: { studentProfileId_courseId_termId: { studentProfileId: profile.id, courseId: course.id, termId: currentTerm.id } },
        create: {
          studentProfileId: profile.id,
          courseId: course.id,
          termId: currentTerm.id,
          status: courseIndex === 4 ? EnrollmentStatus.COMPLETED : EnrollmentStatus.ACTIVE,
          progressPercent: 35 + ((index + courseIndex) % 60),
        },
        update: {
          status: courseIndex === 4 ? EnrollmentStatus.COMPLETED : EnrollmentStatus.ACTIVE,
          progressPercent: 35 + ((index + courseIndex) % 60),
        },
      });
    }
  }
}

async function seedDocumentsResources(context: Awaited<ReturnType<typeof seedAcademicStructure>>, userContext: Awaited<ReturnType<typeof seedUsers>>) {
  const currentTerm = context.terms.get("2025/2026-1");
  const courses = Array.from(context.courses.values());
  const students = userContext.students;
  const admins = userContext.admins;
  const documents: UploadedDocument[] = [];
  const resources: Resource[] = [];

  for (let index = 0; index < 12; index += 1) {
    const course = pick(courses, index);
    const fileName = `${course.code.toLowerCase()}-${pick(["lecture-note", "past-question", "tutorial-solution", "lab-manual"], index)}-${2023 + (index % 3)}.pdf`;
    documents.push(
      await prisma.uploadedDocument.create({
        data: {
          ownerId: pick(students, index).id,
          purpose: UploadedDocumentPurpose.RESOURCE_FILE,
          fileName,
          fileKey: docKey("resources", fileName),
          url: publicFileUrl("resources", fileName),
          mimeType: "application/pdf",
          sizeBytes: 420000 + index * 53210,
          checksum: `sha256-seed-resource-${String(index + 1).padStart(2, "0")}`,
          metadata: { seed: true, courseCode: course.code, storage: "s3-compatible", scanned: index % 2 === 0 },
        },
      }),
    );
  }

  for (let index = 0; index < 10; index += 1) {
    const course = pick(courses, index);
    const type = pick(
      [
        ResourceType.LECTURE_NOTE,
        ResourceType.PAST_QUESTION,
        ResourceType.HANDOUT,
        ResourceType.PAST_QUESTION,
        ResourceType.SLIDE,
        ResourceType.PAST_QUESTION,
        ResourceType.LAB_MANUAL,
        ResourceType.PAST_QUESTION,
        ResourceType.STUDENT_NOTE,
        ResourceType.PAST_QUESTION,
      ],
      index,
    );
    const title = `${course.code} ${pick(["Lecture Notes", "Past Questions", "Revision Handout", "Tutorial Slides", "Lab Manual"], index)} ${2024 + (index % 2)}`;
    const resource = await prisma.resource.upsert({
      where: { slug: `seed-${slugify(title)}` },
      create: {
        courseId: course.id,
        termId: currentTerm?.id,
        authorId: pick(students, index).id,
        verifiedById: pick(admins, index).id,
        title,
        slug: `seed-${slugify(title)}`,
        description: `Curated ${title.toLowerCase()} for ${institution} students.`,
        type,
        status: ResourceStatus.APPROVED,
        visibility: ResourceVisibility.STUDENTS_ONLY,
        tags: [course.code.toLowerCase(), "unilag", pick(["exam-prep", "lecture", "tutorial", "akoka"], index)],
        sourceName: `${institution} ${course.code} class archive`,
        publishedAt: daysFromBase(-20 + index),
        verifiedAt: daysFromBase(-18 + index),
        viewCount: 120 + index * 17,
        downloadCount: 24 + index * 5,
        bookmarkCount: 8 + index,
        metadata: { seed: true, campus: "Akoka", qualityScore: 82 + index, language: "en-NG" },
      },
      update: {
        courseId: course.id,
        termId: currentTerm?.id,
        verifiedById: pick(admins, index).id,
        status: ResourceStatus.APPROVED,
        deletedAt: null,
        tags: [course.code.toLowerCase(), "unilag", pick(["exam-prep", "lecture", "tutorial", "akoka"], index)],
      },
    });
    resources.push(resource);

    const doc = pick(documents, index);
    await prisma.resourceFile.create({
      data: {
        resourceId: resource.id,
        uploadedDocumentId: doc.id,
        label: "Primary PDF",
        fileName: doc.fileName,
        fileKey: doc.fileKey,
        url: doc.url,
        mimeType: doc.mimeType,
        sizeBytes: doc.sizeBytes,
        pageCount: 18 + index * 3,
        sortOrder: 1,
      },
    });

    if (type === ResourceType.PAST_QUESTION) {
      await prisma.pastQuestionMeta.upsert({
        where: { resourceId: resource.id },
        create: {
          resourceId: resource.id,
          examType: pick([ExamType.EXAM, ExamType.TEST, ExamType.MIDTERM], index),
          examYear: 2021 + index,
          institution,
          department: course.departmentId ? pick(departmentSeeds, index).name : null,
          level: `${pick(levelSeeds, index).code} Level`,
          semester: course.semester,
          hasSolutions: index % 2 === 0,
          questionMode: pick(["objective", "theory", "mixed"], index),
        },
        update: { hasSolutions: index % 2 === 0, questionMode: pick(["objective", "theory", "mixed"], index) },
      });
    }

    await prisma.resourceModerationEvent.createMany({
      data: [
        {
          resourceId: resource.id,
          actorId: pick(students, index).id,
          action: ModerationAction.SUBMITTED,
          note: "Student submitted resource for review.",
          metadata: { seed: true, source: "class-representative" },
          createdAt: daysFromBase(-24 + index),
        },
        {
          resourceId: resource.id,
          actorId: pick(admins, index).id,
          action: ModerationAction.APPROVED,
          note: "Checked course match and file readability.",
          metadata: { seed: true, checklist: ["course-code", "readability", "no-sensitive-data"] },
          createdAt: daysFromBase(-18 + index),
        },
      ],
    });
  }

  for (let index = 0; index < 8; index += 1) {
    const course = pick(courses, index + 2);
    const submitter = pick(students, index + 4);
    const fileName = `${course.code.toLowerCase()}-student-submission-${index + 1}.pdf`;
    const doc = await prisma.uploadedDocument.create({
      data: {
        ownerId: submitter.id,
        purpose: UploadedDocumentPurpose.RESOURCE_FILE,
        fileName,
        fileKey: docKey("submissions", fileName),
        url: publicFileUrl("submissions", fileName),
        mimeType: "application/pdf",
        sizeBytes: 260000 + index * 21000,
        checksum: `sha256-seed-submission-${index + 1}`,
        metadata: { seed: true, courseCode: course.code, submittedFrom: "student-dashboard" },
      },
    });
    const submission = await prisma.resourceSubmission.create({
      data: {
        submitterId: submitter.id,
        reviewedById: index % 2 === 0 ? pick(admins, index).id : null,
        courseId: course.id,
        termId: currentTerm?.id,
        title: `[Seed] ${course.code} Class Note Submission ${index + 1}`,
        description: `Student-contributed ${course.title} material pending content curation.`,
        type: pick([ResourceType.STUDENT_NOTE, ResourceType.ASSIGNMENT_SOLUTION, ResourceType.PAST_QUESTION_SOLUTION], index),
        status: pick([SubmissionStatus.SUBMITTED, SubmissionStatus.UNDER_REVIEW, SubmissionStatus.APPROVED, SubmissionStatus.CHANGES_REQUESTED], index),
        tags: [course.code.toLowerCase(), "student-submission", "unilag"],
        reviewerNote: index % 2 === 0 ? "Good quality. Confirmed course code and semester." : null,
        reviewedAt: index % 2 === 0 ? daysFromBase(-4 + index) : null,
      },
    });
    await prisma.resourceSubmissionFile.create({
      data: {
        submissionId: submission.id,
        uploadedDocumentId: doc.id,
        fileName,
        fileKey: doc.fileKey,
        url: doc.url,
        mimeType: doc.mimeType,
        sizeBytes: doc.sizeBytes,
        sortOrder: 1,
      },
    });
  }

  for (let index = 0; index < 18; index += 1) {
    await prisma.resourceBookmark.upsert({
      where: { userId_resourceId: { userId: pick(students, index).id, resourceId: pick(resources, index).id } },
      create: {
        userId: pick(students, index).id,
        resourceId: pick(resources, index).id,
        note: pick(["Revise before test", "Useful for tutorial", "Share with study group"], index),
        createdAt: daysFromBase(-10 + index),
      },
      update: { note: pick(["Revise before test", "Useful for tutorial", "Share with study group"], index) },
    });
    await prisma.resourceDownload.create({
      data: {
        userId: pick(students, index + 3).id,
        resourceId: pick(resources, index).id,
        ipAddress: `102.89.32.${20 + index}`,
        userAgent: "Mozilla/5.0 StudoraSeed/1.0",
        createdAt: daysFromBase(-9 + index),
      },
    });
    await prisma.resourceView.create({
      data: {
        userId: pick(students, index + 6).id,
        resourceId: pick(resources, index).id,
        ipAddress: `197.210.54.${30 + index}`,
        userAgent: "Mozilla/5.0 StudoraSeed/1.0",
        createdAt: daysFromBase(-8 + index),
      },
    });
  }

  return { documents, resources };
}

async function seedBlogAndUpdates(context: Awaited<ReturnType<typeof seedAcademicStructure>>, userContext: Awaited<ReturnType<typeof seedUsers>>) {
  const admins = userContext.admins;
  const students = userContext.students;
  const courses = Array.from(context.courses.values());
  const categories: BlogCategory[] = [];
  const tags: BlogTag[] = [];
  const posts: BlogPost[] = [];
  const updates: Update[] = [];

  for (const name of ["Study Skills", "Campus News", "Academic Resources", "Career Prep", "Student Finance"]) {
    categories.push(
      await prisma.blogCategory.upsert({
        where: { slug: slugify(name) },
        create: { name, slug: slugify(name), description: `${name} articles for Nigerian university students.` },
        update: { name, description: `${name} articles for Nigerian university students.` },
      }),
    );
  }

  for (const name of ["unilag", "exam prep", "cgpa", "paystack", "course registration", "past questions", "campus life"]) {
    tags.push(
      await prisma.blogTag.upsert({
        where: { slug: slugify(name) },
        create: { name, slug: slugify(name) },
        update: { name },
      }),
    );
  }

  for (let index = 0; index < 7; index += 1) {
    const title = pick([
      "How to Organize Lecture Notes Before Mid-Semester Tests",
      "Using Past Questions Without Memorizing Answers Blindly",
      "A Practical Guide to GPA Planning in Nigerian Universities",
      "What Freshers Should Know About Course Registration",
      "Building a Weekly Reading Routine Around Lagos Traffic",
      "How Class Representatives Can Share Resources Responsibly",
      "Preparing for Practical Exams With Lab Manuals",
    ], index);
    const post = await prisma.blogPost.upsert({
      where: { slug: `seed-${slugify(title)}` },
      create: {
        authorId: pick(admins, index).id,
        categoryId: pick(categories, index).id,
        courseId: pick(courses, index).id,
        title,
        slug: `seed-${slugify(title)}`,
        excerpt: `A practical Studora guide for ${institution} students.`,
        content: `# ${title}\n\nThis guide uses realistic study routines, campus constraints, and department workflows to help students prepare better.\n\n- Plan around lecture hours.\n- Use verified resources.\n- Track progress each week.`,
        coverImageUrl: `https://cdn.studora.com.ng/blog/seed-${index + 1}.jpg`,
        status: ContentStatus.PUBLISHED,
        featured: index < 2,
        publishedAt: daysFromBase(-30 + index),
        metadata: { seed: true, readingMinutes: 4 + index, audience: "students" },
      },
      update: {
        authorId: pick(admins, index).id,
        categoryId: pick(categories, index).id,
        status: ContentStatus.PUBLISHED,
        deletedAt: null,
        metadata: { seed: true, readingMinutes: 4 + index, audience: "students" },
      },
    });
    posts.push(post);
    for (const tag of [pick(tags, index), pick(tags, index + 2), pick(tags, index + 4)]) {
      await prisma.blogPostTag.upsert({
        where: { postId_tagId: { postId: post.id, tagId: tag.id } },
        create: { postId: post.id, tagId: tag.id },
        update: {},
      });
    }
  }

  for (let index = 0; index < 6; index += 1) {
    updates.push(
      await prisma.update.create({
        data: {
          authorId: pick(admins, index).id,
          title: `[Seed] ${pick(["New resource review queue", "Payment receipt improvements", "Exam preparation week", "Campus rollout notice", "Tool maintenance window", "Library upload drive"], index)}`,
          body: `Update for Studora users at ${institution}.`,
          type: pick([UpdateType.RESOURCE, UpdateType.PAYMENT, UpdateType.ACADEMIC, UpdateType.EVENT, UpdateType.SYSTEM], index),
          status: ContentStatus.PUBLISHED,
          targetRole: index % 2 === 0 ? UserRole.STUDENT : null,
          targetScope: { seed: true, campus: "Akoka", departments: ["CSC", "EEE", "ACC"] },
          publishedAt: daysFromBase(-12 + index),
          expiresAt: daysFromBase(30 + index),
        },
      }),
    );
  }

  for (let index = 0; index < 20; index += 1) {
    await prisma.updateRead.upsert({
      where: { updateId_userId: { updateId: pick(updates, index).id, userId: pick(students, index).id } },
      create: { updateId: pick(updates, index).id, userId: pick(students, index).id, readAt: daysFromBase(-5 + index) },
      update: { readAt: daysFromBase(-5 + index) },
    });
    await prisma.notification.create({
      data: {
        userId: pick(students, index).id,
        title: pick(["New verified note available", "Payment receipt generated", "Quiz session saved", "Timetable reminder"], index),
        body: `A Studora update is ready for your ${pick(["course", "subscription", "study tool", "timetable"], index)}.`,
        type: pick([UpdateType.RESOURCE, UpdateType.PAYMENT, UpdateType.ACADEMIC, UpdateType.SYSTEM], index),
        status: index % 3 === 0 ? NotificationStatus.READ : NotificationStatus.UNREAD,
        actionUrl: pick(["/student/courses", "/student/profile/downloads", "/student/tools", "/student/updates"], index),
        metadata: { seed: true, priority: pick(["normal", "high", "low"], index) },
        readAt: index % 3 === 0 ? daysFromBase(-1) : null,
        createdAt: daysFromBase(-7 + index),
      },
    });
  }

  return { categories, tags, posts, updates };
}

async function seedTools(userContext: Awaited<ReturnType<typeof seedUsers>>) {
  const tools = new Map<ToolKey, Tool>();
  const students = userContext.students;
  const toolSessions: ToolSession[] = [];

  for (const [key, name, tier] of toolsSeed) {
    tools.set(
      key,
      await prisma.tool.upsert({
        where: { key },
        create: {
          key,
          name,
          tier,
          description: `${name} helps Nigerian students complete study workflows faster.`,
          config: { seed: true, maxInputTokens: tier === ToolTier.PRO ? 16000 : 6000, enabledForCampus: ["UNILAG"] },
        },
        update: {
          name,
          tier,
          isEnabled: true,
          config: { seed: true, maxInputTokens: tier === ToolTier.PRO ? 16000 : 6000, enabledForCampus: ["UNILAG"] },
        },
      }),
    );
  }

  const sessionInputs = [
    ...[
      "CSC201 linked list lecture summary",
      "HIS304 independence era reading",
      "ACC201 financial statements note",
      "EDM401 school leadership chapter",
      "PHY101 mechanics revision note",
    ].map((title) => [ToolKey.AI_NOTE_SUMMARIZER, title] as const),
    ...[
      "Chat with PHY101 practical manual",
      "CVE301 structural analysis PDF",
      "CSC305 database normalization note",
      "ENG205 African prose reader",
      "MTH202 vector space handout",
    ].map((title) => [ToolKey.PDF_CHAT, title] as const),
    ...[
      "MTH202 eigenvalues quiz",
      "CSC101 computer basics quiz",
      "EEE201 circuit laws quiz",
      "BUS301 operations planning quiz",
      "ACC201 ledger entries quiz",
    ].map((title) => [ToolKey.QUIZ_GENERATOR, title] as const),
    ...[
      "ACC201 accounting concepts deck",
      "CSC201 algorithms flashcards",
      "PHY101 motion equations deck",
      "HIS304 policy timeline deck",
      "EEE302 signal terms deck",
    ].map((title) => [ToolKey.FLASHCARD_GENERATOR, title] as const),
    ...[
      "BUS301 operations case analysis",
      "EDM401 school policy review",
      "ENG205 poetry essay feedback",
      "CVE301 bridge load assignment",
      "ACC201 audit memo analysis",
    ].map((title) => [ToolKey.ASSIGNMENT_ANALYZER, title] as const),
    ...[
      "EEE201 circuit theory past question",
      "CSC305 database exam solution",
      "MTH101 calculus past question",
      "PHY101 electricity test solution",
      "BUS301 operations exam solution",
    ].map((title) => [ToolKey.PAST_QUESTIONS_SOLVER, title] as const),
    ...[
      "First semester GPA projection",
      "Carry-over recovery GPA plan",
      "Final year CGPA target check",
      "Scholarship benchmark GPA estimate",
      "Termly course unit calculator",
    ].map((title) => [ToolKey.GPA_CALCULATOR, title] as const),
    ...[
      "CSC department weekly timetable",
      "Engineering lab and lecture planner",
      "Management sciences reading schedule",
      "Exam revision timetable",
      "Lecture-free Friday study plan",
    ].map((title) => [ToolKey.TIMETABLE_PLANNER, title] as const),
  ] as const;

  for (const [index, [toolKey, title]] of sessionInputs.entries()) {
    const upload = await prisma.uploadedDocument.create({
      data: {
        ownerId: pick(students, index).id,
        purpose: UploadedDocumentPurpose.TOOL_INPUT,
        fileName: `${slugify(title)}.pdf`,
        fileKey: docKey("tools", `${slugify(title)}.pdf`),
        url: publicFileUrl("tools", `${slugify(title)}.pdf`),
        mimeType: "application/pdf",
        sizeBytes: 180000 + index * 40000,
        checksum: `sha256-seed-tool-${index + 1}`,
        metadata: { seed: true, toolKey },
      },
    });
    const session = await prisma.toolSession.create({
      data: {
        userId: pick(students, index).id,
        toolId: tools.get(toolKey)!.id,
        uploadedDocumentId: upload.id,
        title: `[Seed] ${title}`,
        status: ToolSessionStatus.COMPLETED,
        isSaved: true,
        input: { seed: true, prompt: title, courseCode: title.split(" ")[0], language: "en-NG" },
        output: { seed: true, summary: "Generated realistic study output for demo data.", confidence: 0.89 },
        tokenCount: 900 + index * 130,
        startedAt: daysFromBase(-10 + index),
        completedAt: daysFromBase(-10 + index),
      },
    });
    toolSessions.push(session);

    if (toolKey === ToolKey.AI_NOTE_SUMMARIZER) {
      await prisma.aiSummary.create({
        data: {
          toolSessionId: session.id,
          sourceTitle: title,
          summary: "The material explains the core concepts, common exam angles, and recommended revision sequence.",
          keyPoints: ["Understand definitions first", "Practice department past questions", "Review lecturer examples"],
          actionItems: ["Revise examples", "Attempt two past questions", "Discuss unclear parts with study group"],
          readingMinutes: 6,
        },
      });
    }
    if (toolKey === ToolKey.PDF_CHAT) {
      const chat = await prisma.pdfChatSession.create({
        data: { toolSessionId: session.id, documentTitle: title, pageCount: 32 + index },
      });
      await prisma.pdfChatMessage.createMany({
        data: [
          { pdfChatSessionId: chat.id, role: ChatRole.USER, content: "What are the most examinable sections?", citations: { pages: [3, 7] } },
          { pdfChatSessionId: chat.id, role: ChatRole.ASSISTANT, content: "Focus on the definitions, worked examples, and the summary tables.", citations: { pages: [4, 8, 12] } },
        ],
      });
    }
    if (toolKey === ToolKey.QUIZ_GENERATOR) {
      const quiz = await prisma.quizSession.create({
        data: { toolSessionId: session.id, title, difficulty: Difficulty.MEDIUM, totalQuestions: 5, score: 4, maxScore: 5, completedAt: daysFromBase(-2) },
      });
      await prisma.quizQuestion.createMany({
        data: Array.from({ length: 5 }, (_, questionIndex) => ({
          quizSessionId: quiz.id,
          type: pick([QuizQuestionType.OBJECTIVE, QuizQuestionType.TRUE_FALSE, QuizQuestionType.THEORY], questionIndex),
          prompt: `Seed quiz question ${questionIndex + 1} for ${title}?`,
          options: { choices: ["A", "B", "C", "D"] },
          correctAnswer: questionIndex % 2 === 0 ? "A" : "B",
          explanation: "The answer follows from the lecture note definitions and examples.",
          userAnswer: questionIndex === 3 ? "C" : questionIndex % 2 === 0 ? "A" : "B",
          isCorrect: questionIndex !== 3,
          sortOrder: questionIndex + 1,
        })),
      });
    }
    if (toolKey === ToolKey.FLASHCARD_GENERATOR) {
      const deck = await prisma.flashcardDeck.create({
        data: { toolSessionId: session.id, title, description: "Core terms for quick revision." },
      });
      await prisma.flashcard.createMany({
        data: Array.from({ length: 6 }, (_, cardIndex) => ({
          deckId: deck.id,
          front: `Key concept ${cardIndex + 1}`,
          back: `Concise explanation for key concept ${cardIndex + 1}.`,
          hint: "Check the class note example.",
          sortOrder: cardIndex + 1,
        })),
      });
    }
    if (toolKey === ToolKey.ASSIGNMENT_ANALYZER) {
      await prisma.assignmentAnalysis.create({
        data: {
          toolSessionId: session.id,
          title,
          rubric: { clarity: 20, evidence: 30, structure: 20, originality: 30 },
          feedback: "The submission has a clear structure but needs stronger evidence from local case studies.",
          strengths: ["Clear introduction", "Relevant course terminology", "Good conclusion"],
          improvements: ["Add Nigerian company examples", "Cite class readings", "Tighten recommendations"],
          estimatedGrade: "B+",
        },
      });
    }
    if (toolKey === ToolKey.PAST_QUESTIONS_SOLVER) {
      const solver = await prisma.pastQuestionSolverSession.create({
        data: {
          toolSessionId: session.id,
          courseCode: "EEE201",
          examYear: 2024,
          examType: ExamType.EXAM,
          detectedQuestions: 5,
          confidence: "88.50",
        },
      });
      await prisma.pastQuestionAnswer.createMany({
        data: Array.from({ length: 5 }, (_, answerIndex) => ({
          solverSessionId: solver.id,
          type: pick([QuizQuestionType.THEORY, QuizQuestionType.OBJECTIVE], answerIndex),
          question: `Solve circuit theory question ${answerIndex + 1}.`,
          answer: `Worked answer for question ${answerIndex + 1} with formulas and final result.`,
          explanation: "Apply Ohm's law, Kirchhoff's laws, and simplify the network step by step.",
          confidence: "86.25",
          sortOrder: answerIndex + 1,
        })),
      });
    }
  }

  return { tools, toolSessions };
}

async function seedStudentUtilities(context: Awaited<ReturnType<typeof seedAcademicStructure>>, userContext: Awaited<ReturnType<typeof seedUsers>>) {
  const students = userContext.students.slice(0, 8);
  const courses = Array.from(context.courses.values());
  const currentTerm = context.terms.get("2025/2026-1");

  for (const [index, user] of students.entries()) {
    const gpa = await prisma.gpaSession.create({
      data: {
        userId: user.id,
        termId: currentTerm?.id,
        title: `[Seed] ${user.firstName}'s 2025/2026 GPA Planner`,
        scale: "5.00",
        gpa: (3.45 + (index % 5) * 0.18).toFixed(2),
        totalUnits: 15,
      },
    });
    await prisma.gpaCourse.createMany({
      data: Array.from({ length: 5 }, (_, courseIndex) => {
        const course = pick(courses, index + courseIndex);
        const grade = pick(["A", "B", "C", "B", "A"], courseIndex);
        return {
          gpaSessionId: gpa.id,
          courseId: course.id,
          courseCode: course.code,
          courseTitle: course.title,
          creditUnits: course.creditUnits ?? 3,
          grade,
          gradePoint: grade === "A" ? "5.00" : grade === "B" ? "4.00" : "3.00",
          sortOrder: courseIndex + 1,
        };
      }),
    });

    const timetable = await prisma.timetable.create({
      data: {
        userId: user.id,
        termId: currentTerm?.id,
        title: `[Seed] ${user.firstName}'s Weekly Lecture Timetable`,
        isDefault: true,
      },
    });
    await prisma.timetableEntry.createMany({
      data: Array.from({ length: 5 }, (_, entryIndex) => {
        const course = pick(courses, index + entryIndex);
        return {
          timetableId: timetable.id,
          courseId: course.id,
          title: `${course.code} ${pick(["Lecture", "Tutorial", "Lab", "Revision"], entryIndex)}`,
          location: pick(["LT 026", "New Hall A", "Science Block Room 204", "Engineering Lab 3", "Faculty Boardroom"], entryIndex),
          dayOfWeek: entryIndex + 1,
          startsAt: `${8 + entryIndex}:00`,
          endsAt: `${10 + entryIndex}:00`,
          color: pick(["#4f46e5", "#0891b2", "#059669", "#d97706", "#be123c"], entryIndex),
          notes: "Seeded timetable entry with realistic campus location.",
        };
      }),
    });
  }
}

async function seedBilling(userContext: Awaited<ReturnType<typeof seedUsers>>) {
  const planSeeds = [
    ["free", "Studora Free", PlanTier.FREE, BillingInterval.MONTHLY, 0],
    ["student-pro-monthly", "Student Pro Monthly", PlanTier.PRO, BillingInterval.MONTHLY, 250000],
    ["student-pro-termly", "Student Pro Termly", PlanTier.PRO, BillingInterval.TERMLY, 650000],
    ["premium-yearly", "Premium Yearly", PlanTier.PREMIUM, BillingInterval.YEARLY, 2400000],
    ["department-pack", "Department Pack", PlanTier.PREMIUM, BillingInterval.ONE_TIME, 5000000],
  ] as const;
  const plans: Plan[] = [];
  const students = userContext.students;
  const paymentReferences = Array.from({ length: 8 }, (_, index) => `SEED-PAYSTACK-${String(index + 1).padStart(4, "0")}`);
  const subscriptionRefs = Array.from({ length: 8 }, (_, index) => `seed_sub_${String(index + 1).padStart(3, "0")}`);

  for (const [slug, name, tier, interval, priceCents] of planSeeds) {
    plans.push(
      await prisma.plan.upsert({
        where: { slug },
        create: {
          slug,
          name,
          tier,
          interval,
          priceCents,
          currency: "NGN",
          features: { seed: true, items: ["Verified resources", "Saved tool sessions", "Priority support"] },
          toolLimits: { summaries: tier === PlanTier.FREE ? 5 : 100, pdfChats: tier === PlanTier.FREE ? 2 : 50 },
          providerPriceId: `paystack_seed_${slug}`,
        },
        update: {
          name,
          tier,
          interval,
          priceCents,
          currency: "NGN",
          isActive: true,
          providerPriceId: `paystack_seed_${slug}`,
        },
      }),
    );
  }

  const existingPayments = await prisma.payment.findMany({
    where: { reference: { in: paymentReferences } },
    select: { id: true },
  });
  const existingPaymentIds = existingPayments.map((payment) => payment.id);
  await prisma.refund.deleteMany({ where: { paymentId: { in: existingPaymentIds } } });
  await prisma.invoice.deleteMany({ where: { paymentId: { in: existingPaymentIds } } });
  await prisma.payment.deleteMany({ where: { id: { in: existingPaymentIds } } });
  await prisma.subscription.deleteMany({ where: { providerSubscriptionId: { in: subscriptionRefs } } });

  for (let index = 0; index < 8; index += 1) {
    const user = pick(students, index);
    const plan = pick(plans.slice(1), index);
    const subscription = await prisma.subscription.create({
      data: {
        userId: user.id,
        planId: plan.id,
        status: pick([SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING, SubscriptionStatus.PAST_DUE], index),
        provider: PaymentProvider.PAYSTACK,
        providerCustomerId: `seed_cus_${String(index + 1).padStart(3, "0")}`,
        providerSubscriptionId: subscriptionRefs[index],
        startedAt: daysFromBase(-50 + index),
        currentPeriodStart: daysFromBase(-20 + index),
        currentPeriodEnd: daysFromBase(10 + index),
      },
    });
    const payment = await prisma.payment.create({
      data: {
        userId: user.id,
        planId: plan.id,
        subscriptionId: subscription.id,
        provider: PaymentProvider.PAYSTACK,
        method: pick([PaymentMethod.CARD, PaymentMethod.BANK_TRANSFER, PaymentMethod.USSD], index),
        status: index === 6 ? PaymentStatus.FAILED : PaymentStatus.SUCCESSFUL,
        amountCents: plan.priceCents,
        currency: "NGN",
        reference: paymentReferences[index],
        providerRef: `paystack-trx-seed-${String(index + 1).padStart(4, "0")}`,
        description: `${plan.name} subscription payment`,
        metadata: { seed: true, channel: "paystack", bank: pick(["GTBank", "Access Bank", "Zenith Bank"], index) },
        paidAt: index === 6 ? null : daysFromBase(-18 + index),
      },
    });
    await prisma.invoice.create({
      data: {
        paymentId: payment.id,
        invoiceNo: `STD-INV-2026-${String(index + 1).padStart(4, "0")}`,
        issuedAt: daysFromBase(-18 + index),
        dueAt: daysFromBase(-15 + index),
        pdfUrl: `https://cdn.studora.com.ng/invoices/STD-INV-2026-${String(index + 1).padStart(4, "0")}.pdf`,
        metadata: { seed: true, currency: "NGN", provider: "paystack" },
      },
    });
    if (index < 5) {
      await prisma.refund.create({
        data: {
          paymentId: payment.id,
          status: PaymentStatus.REFUNDED,
          amountCents: Math.max(50000, Math.floor(plan.priceCents / 2)),
          reason: pick(
            [
              "Duplicate student payment reversed after support review.",
              "Student downgraded before term access started.",
              "Bank transfer was reconciled twice by provider.",
              "Manual support refund for failed access activation.",
              "Partial refund after department pack adjustment.",
            ],
            index,
          ),
          providerRef: `paystack-refund-seed-${index + 1}`,
        },
      });
    }
  }
}

async function seedOperations(userContext: Awaited<ReturnType<typeof seedUsers>>) {
  const actors = [...userContext.admins, ...userContext.students.slice(0, 4)];
  for (let index = 0; index < 10; index += 1) {
    await prisma.auditLog.create({
      data: {
        actorId: pick(actors, index).id,
        action: pick([AuditAction.CREATE, AuditAction.UPDATE, AuditAction.APPROVE, AuditAction.PUBLISH, AuditAction.EXPORT], index),
        entityType: pick(["Resource", "Payment", "BlogPost", "SystemSetting", "Course"], index),
        entityId: `seed:${index + 1}`,
        before: { seed: true, status: "previous" },
        after: { seed: true, status: "current" },
        ipAddress: `102.89.40.${40 + index}`,
        userAgent: "Studora Admin Console Seed/1.0",
        createdAt: daysFromBase(-6 + index),
      },
    });
  }

  const settings = [
    ["site.waitlist_enabled", false, "Controls whether public auth routes redirect to the waitlist."],
    ["resources.auto_approve_trusted_submitters", false, "Requires admin review before publishing student uploads."],
    ["billing.default_currency", "NGN", "Default billing currency for Nigerian campus payments."],
    ["tools.daily_free_summary_limit", 5, "Daily AI note summaries for free students."],
    ["notifications.digest_hour", 18, "Local hour for daily student notification digests."],
  ] as const;
  for (const [key, value, description] of settings) {
    await prisma.systemSetting.upsert({
      where: { key },
      create: { key, value: { seed: true, value }, description, isPublic: key.startsWith("site.") || key.startsWith("billing.") },
      update: { value: { seed: true, value }, description, isPublic: key.startsWith("site.") || key.startsWith("billing.") },
    });
  }

  const events: WebhookEvent[] = [];
  for (let index = 0; index < 6; index += 1) {
    events.push(
      await prisma.webhookEvent.upsert({
        where: { provider_externalId: { provider: "paystack", externalId: `seed_event_${String(index + 1).padStart(3, "0")}` } },
        create: {
          provider: "paystack",
          eventType: pick(["charge.success", "subscription.create", "invoice.create", "refund.processed"], index),
          externalId: `seed_event_${String(index + 1).padStart(3, "0")}`,
          payload: { seed: true, data: { reference: `SEED-PAYSTACK-${String(index + 1).padStart(4, "0")}`, currency: "NGN" } },
          processedAt: index === 4 ? null : daysFromBase(-3 + index),
          error: index === 4 ? "Pending retry after signature verification timeout." : null,
        },
        update: {
          payload: { seed: true, data: { reference: `SEED-PAYSTACK-${String(index + 1).padStart(4, "0")}`, currency: "NGN" } },
          processedAt: index === 4 ? null : daysFromBase(-3 + index),
          error: index === 4 ? "Pending retry after signature verification timeout." : null,
        },
      }),
    );
  }
  return events;
}

async function main() {
  console.log("Seeding Studora demo data...");
  await clearSeededChildData();
  const academic = await seedAcademicStructure();
  const users = await seedUsers(academic);
  await seedEnrollments(academic, users);
  await seedDocumentsResources(academic, users);
  await seedBlogAndUpdates(academic, users);
  await seedTools(users);
  await seedStudentUtilities(academic, users);
  await seedBilling(users);
  await seedOperations(users);
  console.log(`Seed complete: ${users.students.length} students, ${users.admins.length} admins, ${courseSeeds.length} courses.`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
