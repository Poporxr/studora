import "dotenv/config";
import prisma from "@/lib/prisma";

// Seeds the global, shared academic taxonomy: Faculty, Department, AcademicLevel,
// and a starter pack of CourseTemplate rows. These are NOT scoped to any
// institution — Nigerian NUC/NBTE/NCCE curricula are standardized nationally, so
// there is one shared list rather than one per university. Course rows themselves
// stay per-university and are created lazily (on first reference) from a
// CourseTemplate, or crowdsourced — this script only seeds the shared catalog.
//
// Intentionally standalone (does not import prisma/seed.ts, whose main() runs
// unconditionally on import and would regenerate all the per-university demo
// content that was just wiped).

type FacultySeed = { code: string; name: string; description: string };
type DepartmentSeed = { facultyCode: string; code: string; name: string };

const facultySeeds: FacultySeed[] = [
  { code: "SCI", name: "Faculty of Science", description: "Natural, computational, and laboratory science programmes." },
  { code: "ENG", name: "Faculty of Engineering", description: "Engineering design, systems, and applied technology programmes." },
  { code: "MGT", name: "Faculty of Management Sciences", description: "Business, accounting, finance, and organizational programmes." },
  { code: "ART", name: "Faculty of Arts", description: "Language, literature, history, and creative humanities programmes." },
  { code: "EDU", name: "Faculty of Education", description: "Teacher education, curriculum studies, and educational leadership." },
  { code: "LAW", name: "Faculty of Law", description: "Legal studies, governance, and public policy programmes." },
  { code: "SOC", name: "Faculty of Social Sciences", description: "Social research, economics, psychology, and civic systems." },
  { code: "ENV", name: "Faculty of Environmental Sciences", description: "Built environment, planning, surveying, and design programmes." },
  { code: "PHA", name: "Faculty of Pharmacy", description: "Pharmaceutical science, clinical pharmacy, and drug systems." },
  { code: "MED", name: "Faculty of Basic Medical Sciences", description: "Foundational medical sciences and health research programmes." },
  { code: "CMS", name: "Faculty of Clinical Sciences", description: "Clinical training, diagnostics, and medical practice programmes." },
  { code: "DEN", name: "Faculty of Dental Sciences", description: "Oral health, dental surgery, and preventive dentistry." },
  { code: "AGR", name: "Faculty of Agriculture", description: "Food systems, agribusiness, soil science, and crop production." },
  { code: "COM", name: "Faculty of Communication and Media Studies", description: "Journalism, communication strategy, and digital media studies." },
  { code: "ARC", name: "Faculty of Architecture", description: "Architecture, urban design, and spatial systems." },
  { code: "TRN", name: "Faculty of Transport and Logistics", description: "Transport systems, mobility planning, and logistics management." },
  { code: "OCE", name: "Faculty of Oceanography", description: "Marine science, coastal systems, and ocean resource management." },
  { code: "ICT", name: "Faculty of Computing and Information Technology", description: "Software systems, data, security, and digital infrastructure." },
  { code: "PUB", name: "Faculty of Public Health", description: "Population health, epidemiology, and community health systems." },
];

const departmentCatalog = {
  SCI: [
    ["CSC", "Computer Science"],
    ["MTH", "Mathematics"],
    ["PHY", "Physics"],
    ["CHM", "Chemistry"],
    ["BIO", "Biological Sciences"],
  ],
  ENG: [
    ["EEE", "Electrical and Electronics Engineering"],
    ["CVE", "Civil and Environmental Engineering"],
    ["MEE", "Mechanical Engineering"],
    ["CHE", "Chemical Engineering"],
    ["CPE", "Computer Engineering"],
  ],
  MGT: [
    ["ACC", "Accounting"],
    ["BUS", "Business Administration"],
    ["FIN", "Finance"],
    ["MKT", "Marketing"],
    ["PAD", "Public Administration"],
  ],
  ART: [
    ["ENG-LIT", "English and Literary Studies"],
    ["HIS", "History and Strategic Studies"],
    ["PHI", "Philosophy"],
    ["CRS", "Creative Arts"],
    ["LIN", "Linguistics"],
  ],
  EDU: [
    ["EDM", "Educational Management"],
    ["CUR", "Curriculum Studies"],
    ["GCE", "Guidance and Counselling"],
    ["TED", "Technology Education"],
    ["SED", "Science Education"],
  ],
  LAW: [
    ["PUL", "Public Law"],
    ["PRL", "Private Law"],
    ["CML", "Commercial and Industrial Law"],
    ["JIL", "Jurisprudence and International Law"],
    ["LCP", "Legal Practice"],
  ],
  SOC: [
    ["ECO", "Economics"],
    ["POL", "Political Science"],
    ["PSY", "Psychology"],
    ["SOCIO", "Sociology"],
    ["GEO", "Geography"],
  ],
  ENV: [
    ["ARC", "Architecture"],
    ["ESM", "Estate Management"],
    ["URP", "Urban and Regional Planning"],
    ["QSV", "Quantity Surveying"],
    ["BLD", "Building Technology"],
  ],
} satisfies Record<string, readonly (readonly [string, string])[]>;

const departmentSeeds: DepartmentSeed[] = Object.entries(departmentCatalog).flatMap(([facultyCode, departments]) =>
  departments.map(([code, name]) => ({ facultyCode, code, name })),
);

const majorFacultySeeds = facultySeeds.filter((faculty) => Object.keys(departmentCatalog).includes(faculty.code));

// 500/600 cover the longer professional programmes (Medicine and Surgery,
// Pharmacy, some Engineering/Law tracks run 5-6 years) — not just the
// standard 4-year degree.
const levelSeeds = ["100", "200", "300", "400", "500", "600"].map((level, index) => ({
  code: level,
  name: `${level} Level`,
  rank: index + 1,
}));

// A starter pack of universal NUC courses every student encounters, independent
// of department — seeded as global CourseTemplate rows (facultyId/departmentId
// left null). Per-department CourseTemplate rows are also seeded below so the
// hybrid model (pre-seed common courses, crowdsource the rest) has real coverage
// on day one.
const universalCourseTemplates = [
  { code: "GST111", title: "Communication in English I", creditUnits: 2, semester: 1, level: "100" },
  { code: "GST112", title: "Nigerian Peoples and Culture", creditUnits: 2, semester: 2, level: "100" },
  { code: "GST113", title: "Philosophy, Logic and Human Existence", creditUnits: 2, semester: 1, level: "100" },
  { code: "GST122", title: "Communication in English II", creditUnits: 2, semester: 2, level: "100" },
  { code: "GST211", title: "Peace and Conflict Resolution", creditUnits: 2, semester: 1, level: "200" },
  { code: "GST212", title: "Entrepreneurship and Innovation", creditUnits: 2, semester: 2, level: "200" },
  { code: "MTH101", title: "Elementary Mathematics I", creditUnits: 3, semester: 1, level: "100" },
  { code: "MTH102", title: "Elementary Mathematics II", creditUnits: 3, semester: 2, level: "100" },
  { code: "PHY101", title: "General Physics I", creditUnits: 3, semester: 1, level: "100" },
  { code: "CHM101", title: "General Chemistry I", creditUnits: 3, semester: 1, level: "100" },
] as const;

function coursePrefix(departmentCode: string) {
  return departmentCode.replace(/[^A-Z0-9]/g, "").slice(0, 3).padEnd(3, "X");
}

async function main() {
  const faculties = new Map<string, { id: string }>();
  const departments = new Map<string, { id: string }>();
  const levels = new Map<string, { id: string }>();

  for (const faculty of majorFacultySeeds) {
    const record = await prisma.faculty.upsert({
      where: { code: faculty.code },
      create: { ...faculty },
      update: { name: faculty.name, description: faculty.description, isActive: true, deletedAt: null },
    });
    faculties.set(faculty.code, record);
  }

  for (const department of departmentSeeds) {
    const faculty = faculties.get(department.facultyCode);
    if (!faculty) throw new Error(`Missing faculty ${department.facultyCode}`);
    const record = await prisma.department.upsert({
      where: { code: department.code },
      create: {
        code: department.code,
        name: department.name,
        description: `${department.name}.`,
        facultyId: faculty.id,
      },
      update: {
        name: department.name,
        description: `${department.name}.`,
        facultyId: faculty.id,
        isActive: true,
        deletedAt: null,
      },
    });
    departments.set(department.code, record);
  }

  for (const level of levelSeeds) {
    const record = await prisma.academicLevel.upsert({
      where: { code: level.code },
      create: { ...level },
      update: { name: level.name, rank: level.rank },
    });
    levels.set(level.code, record);
  }

  let templateCount = 0;

  for (const template of universalCourseTemplates) {
    const levelRecord = levels.get(template.level);
    if (!levelRecord) throw new Error(`Missing level ${template.level} for template ${template.code}`);
    await prisma.courseTemplate.upsert({
      where: { code: template.code },
      create: {
        code: template.code,
        title: template.title,
        description: `${template.title} — universal first/second year course.`,
        creditUnits: template.creditUnits,
        semester: template.semester,
        levelId: levelRecord.id,
      },
      update: {
        title: template.title,
        creditUnits: template.creditUnits,
        semester: template.semester,
        levelId: levelRecord.id,
      },
    });
    templateCount += 1;
  }

  // One 100-level "Foundations" template per department, so the hybrid model has
  // immediate department-specific coverage beyond the universal GST/MTH/PHY set.
  for (const department of departmentSeeds) {
    const departmentRecord = departments.get(department.code);
    const facultyRecord = faculties.get(department.facultyCode);
    const levelRecord = levels.get("100");
    if (!departmentRecord || !facultyRecord || !levelRecord) continue;

    const code = `${coursePrefix(department.code)}101`;
    await prisma.courseTemplate.upsert({
      where: { code },
      create: {
        code,
        title: `${department.name} Foundations`,
        description: `Introductory ${department.name} course for 100-level students.`,
        facultyId: facultyRecord.id,
        departmentId: departmentRecord.id,
        levelId: levelRecord.id,
        creditUnits: 3,
        semester: 1,
      },
      update: {
        title: `${department.name} Foundations`,
        facultyId: facultyRecord.id,
        departmentId: departmentRecord.id,
        levelId: levelRecord.id,
      },
    });
    templateCount += 1;
  }

  console.log(
    JSON.stringify(
      {
        faculties: faculties.size,
        departments: departments.size,
        academicLevels: levels.size,
        courseTemplates: templateCount,
      },
      null,
      2,
    ),
  );

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
