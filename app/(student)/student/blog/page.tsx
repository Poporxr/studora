import { StudentBlogIndexClient } from "../_components/student-blog-index-client";
import { getStudentBlogIndexData } from "../_components/student-blog-db";

export default async function BlogPage() {
  const { articles, categories } = await getStudentBlogIndexData();

  return <StudentBlogIndexClient articles={articles} categories={categories} />;
}
