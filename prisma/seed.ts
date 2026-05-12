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
  University,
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
const primaryUniversityShortName = "UNILAG";
const baseDate = new Date("2026-01-12T09:00:00.000Z");
const minimumSeedRows = 20;
const courseLevelsToSeed = ["100", "200", "300", "400"] as const;
const coursesPerLevelPerDepartment = 12;
const resourcesPerCourse = 35;

type FacultySeed = {
  code: string;
  name: string;
  description: string;
};

type DepartmentSeed = {
  facultyCode: string;
  code: string;
  name: string;
};

type CourseSeed = {
  code: string;
  title: string;
  departmentCode: string;
  levelCode: string;
  creditUnits: number;
  semester: number;
};

type UniversitySeed = {
  name: string;
  slug: string;
  shortName: string;
  state: string;
  city: string;
  website: string;
};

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

function sleep(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function isDatabaseReachabilityError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P1001"
  );
}

function pick<T>(items: readonly T[], index: number) {
  return items[index % items.length];
}

function chunks<T>(items: T[], size: number) {
  const result: T[][] = [];

  for (let index = 0; index < items.length; index += size) {
    result.push(items.slice(index, index + size));
  }

  return result;
}

function seedUuid(namespace: number, index: number) {
  const group = namespace.toString(16).padStart(8, "0").slice(-8);
  const tail = index.toString(16).padStart(12, "0").slice(-12);

  return `${group}-${group.slice(0, 4)}-4000-8000-${tail}`;
}

function matric(index: number, departmentCode: string) {
  return `UNILAG/${String(2021 + (index % 4)).slice(2)}/${departmentCode}/${String(index + 1).padStart(4, "0")}`;
}

const universitySeeds: UniversitySeed[] = [
  {
    name: "University of Lagos",
    slug: "university-of-lagos",
    shortName: "UNILAG",
    state: "Lagos",
    city: "Akoka",
    website: "https://unilag.edu.ng",
  },
  {
    name: "Benue State University",
    slug: "benue-state-university",
    shortName: "BSU",
    state: "Benue",
    city: "Makurdi",
    website: "https://bsu.edu.ng",
  },
  {
    name: "Federal University of Technology Minna",
    slug: "federal-university-of-technology-minna",
    shortName: "FUTMINNA",
    state: "Niger",
    city: "Minna",
    website: "https://futminna.edu.ng",
  },
  {
    name: "Ahmadu Bello University",
    slug: "ahmadu-bello-university",
    shortName: "ABU",
    state: "Kaduna",
    city: "Zaria",
    website: "https://abu.edu.ng",
  },
] satisfies UniversitySeed[];

const facultySeeds: FacultySeed[] = [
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
  {
    code: "LAW",
    name: "Faculty of Law",
    description: "Legal studies, governance, and public policy programmes.",
  },
  {
    code: "SOC",
    name: "Faculty of Social Sciences",
    description: "Social research, economics, psychology, and civic systems.",
  },
  {
    code: "ENV",
    name: "Faculty of Environmental Sciences",
    description: "Built environment, planning, surveying, and design programmes.",
  },
  {
    code: "PHA",
    name: "Faculty of Pharmacy",
    description: "Pharmaceutical science, clinical pharmacy, and drug systems.",
  },
  {
    code: "MED",
    name: "Faculty of Basic Medical Sciences",
    description: "Foundational medical sciences and health research programmes.",
  },
  {
    code: "CMS",
    name: "Faculty of Clinical Sciences",
    description: "Clinical training, diagnostics, and medical practice programmes.",
  },
  {
    code: "DEN",
    name: "Faculty of Dental Sciences",
    description: "Oral health, dental surgery, and preventive dentistry.",
  },
  {
    code: "AGR",
    name: "Faculty of Agriculture",
    description: "Food systems, agribusiness, soil science, and crop production.",
  },
  {
    code: "COM",
    name: "Faculty of Communication and Media Studies",
    description: "Journalism, communication strategy, and digital media studies.",
  },
  {
    code: "ARC",
    name: "Faculty of Architecture",
    description: "Architecture, urban design, and spatial systems.",
  },
  {
    code: "TRN",
    name: "Faculty of Transport and Logistics",
    description: "Transport systems, mobility planning, and logistics management.",
  },
  {
    code: "OCE",
    name: "Faculty of Oceanography",
    description: "Marine science, coastal systems, and ocean resource management.",
  },
  {
    code: "ICT",
    name: "Faculty of Computing and Information Technology",
    description: "Software systems, data, security, and digital infrastructure.",
  },
  {
    code: "PUB",
    name: "Faculty of Public Health",
    description: "Population health, epidemiology, and community health systems.",
  },
] satisfies FacultySeed[];

const departmentSeeds: DepartmentSeed[] = [
  { facultyCode: "SCI", code: "CSC", name: "Computer Science" },
  { facultyCode: "SCI", code: "MTH", name: "Mathematics" },
  { facultyCode: "SCI", code: "PHY", name: "Physics" },
  { facultyCode: "SCI", code: "CHM", name: "Chemistry" },
  { facultyCode: "SCI", code: "BIO", name: "Biological Sciences" },
  { facultyCode: "ENG", code: "EEE", name: "Electrical and Electronics Engineering" },
  { facultyCode: "ENG", code: "CVE", name: "Civil and Environmental Engineering" },
  { facultyCode: "ENG", code: "MEE", name: "Mechanical Engineering" },
  { facultyCode: "ENG", code: "PET", name: "Petroleum and Gas Engineering" },
  { facultyCode: "MGT", code: "ACC", name: "Accounting" },
  { facultyCode: "MGT", code: "BUS", name: "Business Administration" },
  { facultyCode: "MGT", code: "FIN", name: "Finance" },
  { facultyCode: "MGT", code: "MKT", name: "Marketing" },
  { facultyCode: "ART", code: "ENG-LIT", name: "English and Literary Studies" },
  { facultyCode: "ART", code: "HIS", name: "History and Strategic Studies" },
  { facultyCode: "ART", code: "PHI", name: "Philosophy" },
  { facultyCode: "ART", code: "CRS", name: "Creative Arts" },
  { facultyCode: "EDU", code: "EDM", name: "Educational Management" },
  { facultyCode: "EDU", code: "CUR", name: "Curriculum Studies" },
  { facultyCode: "EDU", code: "GCE", name: "Guidance and Counselling" },
] satisfies DepartmentSeed[];

const levelSeeds = Array.from({ length: minimumSeedRows }, (_, index) => {
  const level = (index + 1) * 100;

  return { code: String(level), name: `${level} Level`, rank: index + 1 };
});

const termSeeds = Array.from({ length: minimumSeedRows }, (_, index) => {
  const sessionStartYear = 2021 + Math.floor(index / 2);
  const semester = index % 2 === 0 ? 1 : 2;
  const startsAt =
    semester === 1
      ? `${sessionStartYear + 1}-01-12`
      : `${sessionStartYear + 1}-06-01`;
  const endsAt =
    semester === 1
      ? `${sessionStartYear + 1}-05-08`
      : `${sessionStartYear + 1}-09-25`;

  return {
    name: `${sessionStartYear}/${sessionStartYear + 1} ${
      semester === 1 ? "First" : "Second"
    } Semester`,
    session: `${sessionStartYear}/${sessionStartYear + 1}`,
    semester,
    startsAt,
    endsAt,
    isCurrent: sessionStartYear === 2025 && semester === 1,
  };
});

const courseTopicSeeds = [
  "Foundations",
  "Principles",
  "Laboratory Practice",
  "Quantitative Methods",
  "Professional Ethics",
  "Research Methods",
  "Applied Systems",
  "Field Practice",
  "Seminar",
  "Project Studio",
  "Contemporary Issues",
  "Advanced Applications",
] as const;

function coursePrefix(departmentCode: string) {
  return departmentCode.replace(/[^A-Z0-9]/g, "").slice(0, 3).padEnd(3, "X");
}

function buildCourseSeeds(): CourseSeed[] {
  return departmentSeeds.flatMap((department) =>
    courseLevelsToSeed.flatMap((levelCode) =>
      Array.from({ length: coursesPerLevelPerDepartment }, (_, index) => {
        const courseNumber = Number(levelCode) + index + 1;
        const title = `${department.name} ${pick(courseTopicSeeds, index)}`;

        return {
          code: `${coursePrefix(department.code)}${courseNumber}`,
          title,
          departmentCode: department.code,
          levelCode,
          creditUnits: index % 5 === 0 ? 2 : 3,
          semester: index % 2 === 0 ? 1 : 2,
        };
      }),
    ),
  );
}

const courseSeeds = buildCourseSeeds();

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

async function clearAllData() {
  await prisma.pastQuestionAnswer.deleteMany();
  await prisma.pastQuestionSolverSession.deleteMany();
  await prisma.assignmentAnalysis.deleteMany();
  await prisma.flashcard.deleteMany();
  await prisma.flashcardDeck.deleteMany();
  await prisma.quizQuestion.deleteMany();
  await prisma.quizSession.deleteMany();
  await prisma.pdfChatMessage.deleteMany();
  await prisma.pdfChatSession.deleteMany();
  await prisma.aiSummary.deleteMany();
  await prisma.toolSession.deleteMany();
  await prisma.timetableEntry.deleteMany();
  await prisma.timetable.deleteMany();
  await prisma.gpaCourse.deleteMany();
  await prisma.gpaSession.deleteMany();
  await prisma.refund.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.savedItem.deleteMany();
  await prisma.userBadge.deleteMany();
  await prisma.contributorBadge.deleteMany();
  await prisma.follow.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.updateRead.deleteMany();
  await prisma.update.deleteMany();
  await prisma.blogPostTag.deleteMany();
  await prisma.blogPost.deleteMany();
  await prisma.blogTag.deleteMany();
  await prisma.blogCategory.deleteMany();
  await prisma.resourceModerationEvent.deleteMany();
  await prisma.resourceBookmark.deleteMany();
  await prisma.resourceDownload.deleteMany();
  await prisma.resourceView.deleteMany();
  await prisma.pastQuestionMeta.deleteMany();
  await prisma.resourceFile.deleteMany();
  await prisma.resource.deleteMany();
  await prisma.resourceSubmissionFile.deleteMany();
  await prisma.resourceSubmission.deleteMany();
  await prisma.uploadedDocument.deleteMany();
  await prisma.courseEnrollment.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.webhookEvent.deleteMany();
  await prisma.systemSetting.deleteMany();
  await prisma.plan.deleteMany();
  await prisma.tool.deleteMany();
  await prisma.course.deleteMany();
  await prisma.academicTerm.deleteMany();
  await prisma.academicLevel.deleteMany();
  await prisma.department.deleteMany();
  await prisma.faculty.deleteMany();
  await prisma.university.deleteMany();
  await prisma.user.deleteMany();
}

async function seedAcademicStructure() {
  const universities = new Map<string, University>();
  const faculties = new Map<string, Faculty>();
  const departments = new Map<string, Department>();
  const levels = new Map<string, AcademicLevel>();
  const terms = new Map<string, AcademicTerm>();
  const courses = new Map<string, Course>();

  for (const university of universitySeeds) {
    universities.set(
      university.shortName,
      await prisma.university.upsert({
        where: { slug: university.slug },
        create: {
          ...university,
          country: "Nigeria",
          isActive: true,
          metadata: { seed: true },
        },
        update: {
          name: university.name,
          shortName: university.shortName,
          state: university.state,
          city: university.city,
          website: university.website,
          isActive: true,
          deletedAt: null,
          metadata: { seed: true },
        },
      }),
    );
  }

  const primaryUniversity = universities.get(primaryUniversityShortName);
  if (!primaryUniversity) throw new Error(`Missing primary university ${primaryUniversityShortName}`);

  for (const faculty of facultySeeds) {
    faculties.set(
      faculty.code,
      await prisma.faculty.upsert({
        where: { universityId_code: { universityId: primaryUniversity.id, code: faculty.code } },
        create: {
          ...faculty,
          universityId: primaryUniversity.id,
        },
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
        where: { universityId_code: { universityId: primaryUniversity.id, code: department.code } },
        create: {
          universityId: primaryUniversity.id,
          code: department.code,
          name: department.name,
          description: `${department.name} at ${institution}.`,
          facultyId: faculty.id,
        },
        update: {
          name: department.name,
          description: `${department.name} at ${institution}.`,
          universityId: primaryUniversity.id,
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
        where: { universityId_code: { universityId: primaryUniversity.id, code: level.code } },
        create: {
          ...level,
          universityId: primaryUniversity.id,
        },
        update: { name: level.name, rank: level.rank },
      }),
    );
  }

  await prisma.academicTerm.updateMany({ where: { universityId: primaryUniversity.id }, data: { isCurrent: false } });
  for (const term of termSeeds) {
    terms.set(
      `${term.session}-${term.semester}`,
      await prisma.academicTerm.upsert({
        where: { universityId_session_semester: { universityId: primaryUniversity.id, session: term.session, semester: term.semester } },
        create: {
          ...term,
          universityId: primaryUniversity.id,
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

  for (const courseSeed of courseSeeds) {
    const { code, title, departmentCode, levelCode, creditUnits, semester } = courseSeed;
    const department = departments.get(departmentCode);
    const level = levels.get(levelCode);
    if (!department || !level) throw new Error(`Missing relation for course ${code}`);
    courses.set(
      code,
      await prisma.course.upsert({
        where: { universityId_code: { universityId: primaryUniversity.id, code } },
        create: {
          universityId: primaryUniversity.id,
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
          universityId: primaryUniversity.id,
          facultyId: department.facultyId,
          departmentId: department.id,
          levelId: level.id,
          isActive: true,
          deletedAt: null,
        },
      }),
    );
  }

  return { universities, primaryUniversity, faculties, departments, levels, terms, courses };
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
    const username = `seed.${slugify(firstName)}.${slugify(lastName)}.${index + 1}`;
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
          universityId: context.primaryUniversity.id,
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
          universityId: context.primaryUniversity.id,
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
    const matchedCourses = courses
      .filter((course) => course.departmentId === profile.departmentId)
      .slice(0, 12);
    for (const [courseIndex, course] of matchedCourses.entries()) {
      await prisma.courseEnrollment.upsert({
        where: { studentProfileId_courseId_termId: { studentProfileId: profile.id, courseId: course.id, termId: currentTerm.id } },
        create: {
          studentProfileId: profile.id,
          courseId: course.id,
          termId: currentTerm.id,
          status: courseIndex === 11 ? EnrollmentStatus.COMPLETED : EnrollmentStatus.ACTIVE,
          progressPercent: 35 + ((index + courseIndex) % 60),
        },
        update: {
          status: courseIndex === 11 ? EnrollmentStatus.COMPLETED : EnrollmentStatus.ACTIVE,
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
  const resourceTypes = [
    ResourceType.LECTURE_NOTE,
    ResourceType.PAST_QUESTION,
    ResourceType.HANDOUT,
    ResourceType.SLIDE,
    ResourceType.TEXTBOOK,
    ResourceType.LAB_MANUAL,
    ResourceType.ASSIGNMENT,
    ResourceType.PAST_QUESTION_SOLUTION,
    ResourceType.STUDENT_NOTE,
    ResourceType.CHEAT_SHEET,
  ] as const;
  const documents = [];
  const resources = [];
  const resourceFiles = [];
  const pastQuestionMetas = [];
  const moderationEvents = [];
  let resourceIndex = 0;

  for (const course of courses) {
    for (let courseResourceIndex = 0; courseResourceIndex < resourcesPerCourse; courseResourceIndex += 1) {
      resourceIndex += 1;
      const type = pick(resourceTypes, courseResourceIndex);
      const suffix = pick(
        [
          "Lecture Pack",
          "Past Question Set",
          "Revision Guide",
          "Tutorial Slides",
          "Lab Manual",
          "Exam Solution",
          "Summary Notes",
        ],
        courseResourceIndex,
      );
      const title = `${course.code} ${suffix} ${String(courseResourceIndex + 1).padStart(2, "0")}`;
      const fileName = `${course.code.toLowerCase()}-${slugify(suffix)}-${String(courseResourceIndex + 1).padStart(2, "0")}.pdf`;
      const documentId = seedUuid(0x1001, resourceIndex);
      const resourceId = seedUuid(0x2001, resourceIndex);

      documents.push({
        id: documentId,
        ownerId: pick(students, resourceIndex).id,
        purpose: UploadedDocumentPurpose.RESOURCE_FILE,
        fileName,
        fileKey: docKey("resources", fileName),
        url: publicFileUrl("resources", fileName),
        mimeType: "application/pdf",
        sizeBytes: 320000 + (courseResourceIndex + 1) * 41230,
        checksum: `sha256-seed-resource-${course.code}-${courseResourceIndex + 1}`,
        metadata: { seed: true, courseCode: course.code, storage: "s3-compatible", scanned: courseResourceIndex % 2 === 0 },
      });

      resources.push({
        id: resourceId,
        universityId: context.primaryUniversity.id,
        courseId: course.id,
        termId: currentTerm?.id,
        authorId: pick(students, resourceIndex).id,
        verifiedById: pick(admins, resourceIndex).id,
        title,
        slug: `seed-${slugify(title)}`,
        description: `Curated ${title.toLowerCase()} for ${institution} students.`,
        type,
        status: ResourceStatus.APPROVED,
        visibility: pick(
          [
            ResourceVisibility.PUBLIC,
            ResourceVisibility.STUDENTS_ONLY,
            ResourceVisibility.COURSE_ONLY,
          ],
          courseResourceIndex,
        ),
        tags: [course.code.toLowerCase(), "unilag", pick(["exam-prep", "lecture", "tutorial", "akoka"], courseResourceIndex)],
        sourceName: `${institution} ${course.code} class archive`,
        publishedAt: daysFromBase(-60 + (resourceIndex % 45)),
        verifiedAt: daysFromBase(-58 + (resourceIndex % 45)),
        viewCount: 120 + resourceIndex * 3,
        downloadCount: 24 + resourceIndex,
        bookmarkCount: 8 + (resourceIndex % 40),
        metadata: { seed: true, campus: "Akoka", qualityScore: 72 + (resourceIndex % 25), language: "en-NG" },
      });

      resourceFiles.push({
        id: seedUuid(0x3001, resourceIndex),
        resourceId,
        uploadedDocumentId: documentId,
        label: "Primary PDF",
        fileName,
        fileKey: docKey("resources", fileName),
        url: publicFileUrl("resources", fileName),
        mimeType: "application/pdf",
        sizeBytes: 320000 + (courseResourceIndex + 1) * 41230,
        pageCount: 12 + (courseResourceIndex % 35),
        sortOrder: 1,
      });

      if (type === ResourceType.PAST_QUESTION || type === ResourceType.PAST_QUESTION_SOLUTION) {
        pastQuestionMetas.push({
          id: seedUuid(0x4001, resourceIndex),
          resourceId,
          universityId: context.primaryUniversity.id,
          examType: pick([ExamType.EXAM, ExamType.TEST, ExamType.MIDTERM], courseResourceIndex),
          examYear: 2018 + (courseResourceIndex % 8),
          institutionName: institution,
          department: course.departmentId ? "Course department archive" : null,
          level: course.levelId ? "Department level" : null,
          semester: course.semester,
          hasSolutions: type === ResourceType.PAST_QUESTION_SOLUTION,
          questionMode: pick(["objective", "theory", "mixed"], courseResourceIndex),
        });
      }

      moderationEvents.push(
        {
          id: seedUuid(0x5001, resourceIndex * 2),
          resourceId,
          actorId: pick(students, resourceIndex).id,
          action: ModerationAction.SUBMITTED,
          note: "Student submitted resource for review.",
          metadata: { seed: true, source: "class-representative" },
          createdAt: daysFromBase(-70 + (resourceIndex % 45)),
        },
        {
          id: seedUuid(0x5001, resourceIndex * 2 + 1),
          resourceId,
          actorId: pick(admins, resourceIndex).id,
          action: ModerationAction.APPROVED,
          note: "Checked course match and file readability.",
          metadata: { seed: true, checklist: ["course-code", "readability", "no-sensitive-data"] },
          createdAt: daysFromBase(-68 + (resourceIndex % 45)),
        },
      );
    }
  }

  for (const batch of chunks(documents, 500)) {
    await prisma.uploadedDocument.createMany({ data: batch, skipDuplicates: true });
  }
  for (const batch of chunks(resources, 500)) {
    await prisma.resource.createMany({ data: batch, skipDuplicates: true });
  }
  for (const batch of chunks(resourceFiles, 500)) {
    await prisma.resourceFile.createMany({ data: batch, skipDuplicates: true });
  }
  for (const batch of chunks(pastQuestionMetas, 500)) {
    await prisma.pastQuestionMeta.createMany({ data: batch, skipDuplicates: true });
  }
  for (const batch of chunks(moderationEvents, 500)) {
    await prisma.resourceModerationEvent.createMany({ data: batch, skipDuplicates: true });
  }

  const submissionDocuments = [];
  const submissions = [];
  const submissionFiles = [];
  const submissionCount = Math.max(240, minimumSeedRows);

  for (let index = 0; index < submissionCount; index += 1) {
    const course = pick(courses, index);
    const submitter = pick(students, index + 4);
    const fileName = `${course.code.toLowerCase()}-student-submission-${index + 1}.pdf`;
    const documentId = seedUuid(0x6001, index + 1);
    const submissionId = seedUuid(0x7001, index + 1);

    submissionDocuments.push({
      id: documentId,
      ownerId: submitter.id,
      purpose: UploadedDocumentPurpose.RESOURCE_FILE,
      fileName,
      fileKey: docKey("submissions", fileName),
      url: publicFileUrl("submissions", fileName),
      mimeType: "application/pdf",
      sizeBytes: 260000 + index * 21000,
      checksum: `sha256-seed-submission-${index + 1}`,
      metadata: { seed: true, courseCode: course.code, submittedFrom: "student-dashboard" },
    });
    submissions.push({
      id: submissionId,
      universityId: context.primaryUniversity.id,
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
      reviewedAt: index % 2 === 0 ? daysFromBase(-20 + (index % 30)) : null,
    });
    submissionFiles.push({
      id: seedUuid(0x8001, index + 1),
      submissionId,
      uploadedDocumentId: documentId,
      fileName,
      fileKey: docKey("submissions", fileName),
      url: publicFileUrl("submissions", fileName),
      mimeType: "application/pdf",
      sizeBytes: 260000 + index * 21000,
      sortOrder: 1,
    });
  }

  await prisma.uploadedDocument.createMany({ data: submissionDocuments, skipDuplicates: true });
  await prisma.resourceSubmission.createMany({ data: submissions, skipDuplicates: true });
  await prisma.resourceSubmissionFile.createMany({ data: submissionFiles, skipDuplicates: true });

  const resourceRefs = resources.map((resource) => ({ id: resource.id }));
  const engagementCount = Math.max(240, minimumSeedRows);

  for (let index = 0; index < engagementCount; index += 1) {
    await prisma.resourceBookmark.upsert({
      where: { userId_resourceId: { userId: pick(students, index).id, resourceId: pick(resourceRefs, index).id } },
      create: {
        userId: pick(students, index).id,
        resourceId: pick(resourceRefs, index).id,
        note: pick(["Revise before test", "Useful for tutorial", "Share with study group"], index),
        createdAt: daysFromBase(-10 + index),
      },
      update: { note: pick(["Revise before test", "Useful for tutorial", "Share with study group"], index) },
    });
    await prisma.resourceDownload.create({
      data: {
        userId: pick(students, index + 3).id,
        resourceId: pick(resourceRefs, index).id,
        ipAddress: `102.89.32.${20 + index}`,
        userAgent: "Mozilla/5.0 StudoraSeed/1.0",
        createdAt: daysFromBase(-9 + index),
      },
    });
    await prisma.resourceView.create({
      data: {
        userId: pick(students, index + 6).id,
        resourceId: pick(resourceRefs, index).id,
        ipAddress: `197.210.54.${30 + index}`,
        userAgent: "Mozilla/5.0 StudoraSeed/1.0",
        createdAt: daysFromBase(-8 + index),
      },
    });
  }

  return { documents: [], resources: [] };
}

async function seedBlogAndUpdates(context: Awaited<ReturnType<typeof seedAcademicStructure>>, userContext: Awaited<ReturnType<typeof seedUsers>>) {
  const admins = userContext.admins;
  const students = userContext.students;
  const courses = Array.from(context.courses.values());
  const categories: BlogCategory[] = [];
  const tags: BlogTag[] = [];
  const posts: BlogPost[] = [];
  const updates: Update[] = [];

  const categoryNames = [
    "Study Skills",
    "Campus News",
    "Academic Resources",
    "Career Prep",
    "Student Finance",
    "Exam Strategy",
    "Faculty Guides",
    "Campus Technology",
    "Student Wellness",
    "Research Skills",
    "Scholarships",
    "Internships",
    "Final Year Projects",
    "Library Tips",
    "Course Registration",
    "Department News",
    "Product Updates",
    "Learning Tools",
    "Payments",
    "Student Stories",
  ];
  const tagNames = [
    "unilag",
    "exam prep",
    "cgpa",
    "paystack",
    "course registration",
    "past questions",
    "campus life",
    "lecture notes",
    "assignments",
    "tutorials",
    "freshers",
    "final year",
    "library",
    "hostel",
    "study groups",
    "department",
    "resources",
    "payments",
    "ai tools",
    "timetable",
  ];

  for (const name of categoryNames) {
    categories.push(
      await prisma.blogCategory.upsert({
        where: { slug: slugify(name) },
        create: { name, slug: slugify(name), description: `${name} articles for Nigerian university students.` },
        update: { name, description: `${name} articles for Nigerian university students.` },
      }),
    );
  }

  for (const name of tagNames) {
    tags.push(
      await prisma.blogTag.upsert({
        where: { slug: slugify(name) },
        create: { name, slug: slugify(name) },
        update: { name },
      }),
    );
  }

  const postTitles = [
    "How to Organize Lecture Notes Before Mid-Semester Tests",
    "Using Past Questions Without Memorizing Answers Blindly",
    "A Practical Guide to GPA Planning in Nigerian Universities",
    "What Freshers Should Know About Course Registration",
    "Building a Weekly Reading Routine Around Lagos Traffic",
    "How Class Representatives Can Share Resources Responsibly",
    "Preparing for Practical Exams With Lab Manuals",
    "How to Use Department Resource Hubs",
    "Making the Most of Tutorial Classes",
    "How to Turn Lecture Slides Into Flashcards",
    "A Student Guide to Payment Receipts",
    "Planning Study Blocks Around Timetables",
    "How to Prepare for Open Book Assessments",
    "Building a Course Revision Checklist",
    "Using AI Tools Without Losing Your Voice",
    "How to Review Marking Schemes",
    "Managing Group Assignments With Shared Notes",
    "What to Do When Course Materials Are Missing",
    "How to Track Progress Across 12 Courses",
    "Preparing for Final Year Project Supervision",
  ];

  for (let index = 0; index < postTitles.length; index += 1) {
    const title = postTitles[index];
    const post = await prisma.blogPost.upsert({
      where: { slug: `seed-${slugify(title)}` },
      create: {
        universityId: context.primaryUniversity.id,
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
        universityId: context.primaryUniversity.id,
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

  const updateTitles = [
    "New resource review queue",
    "Payment receipt improvements",
    "Exam preparation week",
    "Campus rollout notice",
    "Tool maintenance window",
    "Library upload drive",
    "Department course pages refreshed",
    "Student timetable reminders",
    "Past question moderation update",
    "New submission review workflow",
    "Freshers onboarding checklist",
    "Course registration support window",
    "AI summarizer quota update",
    "Resource download analytics",
    "Bookmark sync improvements",
    "Faculty resource hubs expanded",
    "Billing reconciliation notice",
    "Study group feature preview",
    "Mobile navigation polish",
    "Semester archive published",
  ];

  for (let index = 0; index < updateTitles.length; index += 1) {
    updates.push(
      await prisma.update.create({
        data: {
          universityId: context.primaryUniversity.id,
          authorId: pick(admins, index).id,
          title: `[Seed] ${updateTitles[index]}`,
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

  for (let index = 0; index < 80; index += 1) {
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

async function seedTools(context: Awaited<ReturnType<typeof seedAcademicStructure>>, userContext: Awaited<ReturnType<typeof seedUsers>>) {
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
          config: { seed: true, maxInputTokens: tier === ToolTier.PRO ? 16000 : 6000, enabledForUniversities: [context.primaryUniversity.id] },
        },
        update: {
          name,
          tier,
          isEnabled: true,
          config: { seed: true, maxInputTokens: tier === ToolTier.PRO ? 16000 : 6000, enabledForUniversities: [context.primaryUniversity.id] },
        },
      }),
    );
  }

  const toolTitleTemplates: Record<ToolKey, readonly string[]> = {
    [ToolKey.AI_NOTE_SUMMARIZER]: [
      "linked list lecture summary",
      "independence era reading",
      "financial statements note",
      "school leadership chapter",
      "mechanics revision note",
    ],
    [ToolKey.PDF_CHAT]: [
      "practical manual chat",
      "structural analysis PDF",
      "database normalization note",
      "African prose reader",
      "vector space handout",
    ],
    [ToolKey.QUIZ_GENERATOR]: [
      "eigenvalues quiz",
      "computer basics quiz",
      "circuit laws quiz",
      "operations planning quiz",
      "ledger entries quiz",
    ],
    [ToolKey.FLASHCARD_GENERATOR]: [
      "accounting concepts deck",
      "algorithms flashcards",
      "motion equations deck",
      "policy timeline deck",
      "signal terms deck",
    ],
    [ToolKey.ASSIGNMENT_ANALYZER]: [
      "operations case analysis",
      "school policy review",
      "poetry essay feedback",
      "bridge load assignment",
      "audit memo analysis",
    ],
    [ToolKey.PAST_QUESTIONS_SOLVER]: [
      "circuit theory past question",
      "database exam solution",
      "calculus past question",
      "electricity test solution",
      "operations exam solution",
    ],
    [ToolKey.GPA_CALCULATOR]: [
      "first semester GPA projection",
      "carry-over recovery GPA plan",
      "final year CGPA target check",
      "scholarship benchmark GPA estimate",
      "termly course unit calculator",
    ],
    [ToolKey.TIMETABLE_PLANNER]: [
      "department weekly timetable",
      "engineering lab and lecture planner",
      "management sciences reading schedule",
      "exam revision timetable",
      "lecture-free Friday study plan",
    ],
  };
  const sessionInputs = (Object.keys(toolTitleTemplates) as ToolKey[]).flatMap((toolKey) =>
    Array.from({ length: minimumSeedRows }, (_, index) => {
      const course = pick(["CSC101", "MTH202", "EEE201", "BUS301", "ACC201"], index);

      return [toolKey, `${course} ${pick(toolTitleTemplates[toolKey], index)} ${index + 1}`] as const;
    }),
  );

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
  const students = userContext.students.slice(0, minimumSeedRows);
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
  const planSeeds = Array.from({ length: minimumSeedRows }, (_, index) => {
    const tier = pick([PlanTier.FREE, PlanTier.PRO, PlanTier.PREMIUM], index);
    const interval = pick(
      [
        BillingInterval.MONTHLY,
        BillingInterval.TERMLY,
        BillingInterval.YEARLY,
        BillingInterval.ONE_TIME,
      ],
      index,
    );

    return [
      `seed-plan-${String(index + 1).padStart(2, "0")}`,
      `Studora ${tier.toLowerCase()} ${index + 1}`,
      tier,
      interval,
      tier === PlanTier.FREE ? 0 : 150000 + index * 75000,
    ] as const;
  });
  const plans: Plan[] = [];
  const students = userContext.students;
  const paymentReferences = Array.from({ length: minimumSeedRows }, (_, index) => `SEED-PAYSTACK-${String(index + 1).padStart(4, "0")}`);
  const subscriptionRefs = Array.from({ length: minimumSeedRows }, (_, index) => `seed_sub_${String(index + 1).padStart(3, "0")}`);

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

  for (let index = 0; index < minimumSeedRows; index += 1) {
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
    await prisma.refund.create({
      data: {
        paymentId: payment.id,
        status: PaymentStatus.REFUNDED,
        amountCents: Math.max(50000, Math.floor(Math.max(plan.priceCents, 100000) / 2)),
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

async function seedOperations(userContext: Awaited<ReturnType<typeof seedUsers>>) {
  const actors = [...userContext.admins, ...userContext.students.slice(0, 4)];
  for (let index = 0; index < minimumSeedRows; index += 1) {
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
    ["resources.minimum_reviewers", 1, "Number of reviewers needed before publishing a resource."],
    ["resources.max_upload_mb", 50, "Maximum resource upload size for student submissions."],
    ["tools.quiz_free_limit", 10, "Daily quiz generator sessions for free students."],
    ["tools.pdf_chat_free_limit", 3, "Daily PDF chat sessions for free students."],
    ["billing.invoice_prefix", "STD", "Invoice prefix for student billing records."],
    ["billing.allow_bank_transfer", true, "Allows bank transfer checkout option."],
    ["notifications.enable_push", true, "Controls push notification eligibility."],
    ["notifications.enable_email_digest", true, "Controls email digest delivery."],
    ["profile.public_profiles_enabled", true, "Allows students to expose public profiles."],
    ["courses.default_page_size", 12, "Default page size for course lists."],
    ["courses.default_resource_sort", "latest", "Default sort for course resource pages."],
    ["blog.featured_limit", 3, "Number of featured blog articles to show."],
    ["waitlist.admin_notification", true, "Sends admin notifications for waitlist joins."],
    ["security.session_timeout_minutes", 30, "Default session timeout hint for admins."],
    ["security.require_admin_2fa", false, "Controls admin two-factor requirement."],
  ] as const;
  for (const [key, value, description] of settings) {
    await prisma.systemSetting.upsert({
      where: { key },
      create: { key, value: { seed: true, value }, description, isPublic: key.startsWith("site.") || key.startsWith("billing.") },
      update: { value: { seed: true, value }, description, isPublic: key.startsWith("site.") || key.startsWith("billing.") },
    });
  }

  const events: WebhookEvent[] = [];
  for (let index = 0; index < minimumSeedRows; index += 1) {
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

async function seedData() {
  console.log("Seeding Studora demo data...");
  await prisma.$connect();
  await clearAllData();
  const academic = await seedAcademicStructure();
  const users = await seedUsers(academic);
  await seedEnrollments(academic, users);
  await seedDocumentsResources(academic, users);
  await seedBlogAndUpdates(academic, users);
  await seedTools(academic, users);
  await seedStudentUtilities(academic, users);
  await seedBilling(users);
  await seedOperations(users);
  console.log(`Seed complete: ${users.students.length} students, ${users.admins.length} admins, ${courseSeeds.length} courses.`);
}

async function main() {
  const maxAttempts = 4;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await seedData();
      return;
    } catch (error) {
      if (!isDatabaseReachabilityError(error) || attempt === maxAttempts) {
        throw error;
      }

      const delayMs = attempt * 5_000;
      console.warn(
        `Database was unreachable. Retrying seed in ${delayMs / 1000}s (${attempt}/${maxAttempts})...`,
      );
      await sleep(delayMs);
    }
  }
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
