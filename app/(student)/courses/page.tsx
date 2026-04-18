import { StudentLinkGrid, StudentPageShell } from "../_components/student-shell";

const courseLinks = [
  {
    href: "/courses/CSC101",
    label: "CSC101",
    hint: "Open the course overview route for Computer Science 101.",
  },
  {
    href: "/courses/MTH201",
    label: "MTH201",
    hint: "Open the course overview route for Mathematics 201.",
  },
  {
    href: "/courses/PHY110/resources",
    label: "PHY110 Resources",
    hint: "Open the nested course resources route for Physics 110.",
  },
];

export default function CoursesPage() {
  return (
    <StudentPageShell
      title="Courses"
      description="This route lists student courses and links into each course overview or its dedicated resources area."
    >
      <StudentLinkGrid items={courseLinks} />
    </StudentPageShell>
  );
}
