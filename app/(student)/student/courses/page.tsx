import { myCourses } from "../_components/student-course-data";
import { StudentCoursesClient } from "../_components/student-courses-client";

export default function CoursesPage() {
  return <StudentCoursesClient courses={myCourses} />;
}
