import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  MapPin,
  Search,
} from "lucide-react";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { getStudentSearchDataFresh } from "@/lib/student-search";
import {
  publishedResourceWhere,
  resourceVisibilityWhere,
} from "@/lib/resource-eligibility";
import {
  DiscoveryEmpty,
  PeopleResults,
  PostResults,
  ResourceResults,
} from "../../_components/discovery-results";
import { PaginatedDiscoveryResults } from "../../_components/discovery-pagination";
import styles from "../../_components/discovery.module.css";

export const dynamic = "force-dynamic";
const tabs = [
  "overview",
  "resources",
  "posts",
  "people",
  "courses",
  "about",
] as const;

export default async function UniversityPage({
  params,
  searchParams,
}: {
  params: Promise<{ universityId: string }>;
  searchParams: Promise<{ tab?: string; q?: string; page?: string }>;
}) {
  const [{ universityId }, search, viewer] = await Promise.all([
    params,
    searchParams,
    requireStudentUser(),
  ]);
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      universityId,
    )
  )
    notFound();
  const university = await prisma.institution.findFirst({
    where: { id: universityId, isActive: true, deletedAt: null },
    select: {
      id: true,
      name: true,
      shortName: true,
      logoUrl: true,
      city: true,
      state: true,
      country: true,
      description: true,
      website: true,
      isVerified: true,
      type: true,
      ownership: true,
    },
  });
  if (!university) notFound();
  const tab = tabs.includes(search.tab as (typeof tabs)[number])
    ? (search.tab as (typeof tabs)[number])
    : "overview";
  const query =
    typeof search.q === "string" ? search.q.trim().slice(0, 160) : "";
  const enrollments = viewer.studentProfile
    ? await prisma.courseEnrollment.findMany({
        where: { studentProfileId: viewer.studentProfile.id, status: "ACTIVE" },
        select: { courseId: true },
      })
    : [];
  const courseIds = enrollments.map((item) => item.courseId);
  const [data, students, courses, resources, departments] = await Promise.all([
    getStudentSearchDataFresh({
      query,
      campusId: university.id,
      universityId: viewer.studentProfile?.universityId,
      courseIds,
      viewerId: viewer.id,
      departmentId: viewer.studentProfile?.departmentId,
    }),
    prisma.studentProfile.count({
      where: {
        universityId,
        status: "ACTIVE",
        user: { status: "ACTIVE", deletedAt: null },
      },
    }),
    prisma.course.count({
      where: { universityId, isActive: true, deletedAt: null },
    }),
    prisma.resource.count({
      where: {
        universityId,
        kind: "RESOURCE",
        AND: [publishedResourceWhere(), resourceVisibilityWhere(courseIds)],
      },
    }),
    prisma.universityDepartment.findMany({
      where: { universityId },
      select: { department: { select: { id: true, name: true } } },
      orderBy: { department: { name: "asc" } },
    }),
  ]);
  const campusResources = data.resources.filter(
    (item) => item.kind === "RESOURCE",
  );
  const posts = data.posts;
  const location = [university.city, university.state, university.country]
    .filter(Boolean)
    .join(", ");
  const href = `/student/university/${university.id}`;
  let website: string | null = null;
  try {
    const url = new URL(university.website ?? "");
    if (url.protocol === "https:" || url.protocol === "http:")
      website = url.href;
  } catch {
    /* Institutions may not have a website. */
  }
  const resultCount =
    tab === "resources"
      ? campusResources.length
      : tab === "posts"
        ? posts.length
        : tab === "people"
          ? data.people.length
          : data.courses.length;
  return (
    <div className={styles.discovery}>
      <div className={styles.main}>
        <header className={styles.campusTopbar}>
          <Link
            href="/student/search?tab=universities"
            aria-label="Explore universities"
          >
            <ArrowLeft size={17} />
          </Link>
          <div>
            <h1>{university.shortName || university.name}</h1>
            <p>University community</p>
          </div>
        </header>
        <div className={styles.campusCover}>
          <span>{university.shortName || "Campus"}</span>
        </div>
        <section className={styles.campusProfile}>
          <div className={styles.campusActions}>
            <div className={styles.campusAvatar}>
              {university.logoUrl ? (
                <Image
                  unoptimized
                  src={university.logoUrl}
                  alt={`${university.name} logo`}
                  width={46}
                  height={46}
                />
              ) : (
                <Building2 size={24} strokeWidth={1.4} />
              )}
            </div>
            {website ? (
              <a
                className={styles.outlineButton}
                href={website}
                target="_blank"
                rel="noopener noreferrer"
              >
                Visit website <ArrowUpRight size={14} />
              </a>
            ) : null}
          </div>
          <h2 className={styles.campusName}>
            {university.name}
            {university.isVerified ? (
              <CheckCircle2
                size={16}
                className={styles.accent}
                aria-label="Verified university"
              />
            ) : null}
          </h2>
          {location ? (
            <p className={styles.campusLocation}>
              <MapPin size={14} />
              {location}
            </p>
          ) : null}
          <p className={styles.campusDescription}>
            {university.description ||
              "A shared space for the people, conversations, and knowledge on campus."}
          </p>
          <div className={styles.campusStats}>
            <Link href={`${href}?tab=people`}>
              <strong>{students.toLocaleString()}</strong> students
            </Link>
            <Link href={`${href}?tab=resources`}>
              <strong>{resources.toLocaleString()}</strong> resources
            </Link>
            <Link href={`${href}?tab=courses`}>
              <strong>{courses.toLocaleString()}</strong> courses
            </Link>
          </div>
        </section>
        <div className={styles.campusTabs}>
          <nav className={styles.tabs} aria-label="University sections">
            {tabs.map((value) => (
              <Link
                key={value}
                aria-current={value === tab ? "page" : undefined}
                href={`${href}?tab=${value}`}
              >
                {value[0].toUpperCase() + value.slice(1)}
              </Link>
            ))}
          </nav>
        </div>
        {tab !== "overview" && tab !== "about" ? (
          <form
            action={href}
            className={`${styles.searchBox} ${styles.campusSearch}`}
            role="search"
          >
            <Search size={15} />
            <input type="hidden" name="tab" value={tab} />
            <input
              name="q"
              key={`${tab}:${query}`}
              defaultValue={query}
              maxLength={160}
              aria-label={`Search university ${tab}`}
              placeholder={`Search ${tab} at ${university.shortName || "this university"}`}
            />
            <button type="submit">Search</button>
          </form>
        ) : null}
        {tab === "overview" ? (
          <>
            <section className={styles.section}>
              <div className={styles.sectionHeading}>
                <h2>From the campus library</h2>
                <Link
                  className={styles.affiliation}
                  href={`${href}?tab=resources`}
                >
                  See all
                </Link>
              </div>
              {campusResources.length ? (
                <ResourceResults resources={campusResources.slice(0, 6)} />
              ) : (
                <DiscoveryEmpty
                  title="The library starts with you"
                  description="Resources shared by this university will appear here."
                />
              )}
            </section>
            {posts.length ? (
              <section className={styles.section}>
                <div className={styles.sectionHeading}>
                  <h2>Campus conversations</h2>
                  <Link
                    className={styles.affiliation}
                    href={`${href}?tab=posts`}
                  >
                    See all
                  </Link>
                </div>
                <PostResults posts={posts.slice(0, 3)} />
              </section>
            ) : null}
            <section className={styles.section}>
              <div className={styles.sectionHeading}>
                <h2>Meet the community</h2>
                <Link
                  className={styles.affiliation}
                  href={`${href}?tab=people`}
                >
                  See all
                </Link>
              </div>
              {data.people.length ? (
                <PeopleResults people={data.people.slice(0, 5)} />
              ) : (
                <DiscoveryEmpty
                  title="Room for new connections"
                  description="Students from this university will appear here."
                />
              )}
            </section>
          </>
        ) : tab === "about" ? (
          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <h2>About {university.shortName || "the university"}</h2>
            </div>
            <p className={styles.about}>
              {university.description ||
                "This university has not added a description yet."}
            </p>
            <p className={styles.campusLocation}>
              {[university.type, university.ownership]
                .filter(Boolean)
                .map((value) => value.replaceAll("_", " ").toLowerCase())
                .join(" / ")}
            </p>
            <h3 className={`${styles.sectionHeading} ${styles.departmentList}`}>
              Departments ({departments.length})
            </h3>
            <ul className={styles.departmentList}>
              {departments.map(({ department }) => (
                <li key={department.id}>{department.name}</li>
              ))}
            </ul>
          </section>
        ) : (
          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <h2>
                {query
                  ? `Results for "${query}"`
                  : tab === "resources"
                    ? "Campus library"
                    : tab === "posts"
                      ? "Campus conversations"
                      : tab === "people"
                        ? "Meet the community"
                        : "Explore courses"}
              </h2>
              <span>{resultCount} results</span>
            </div>
            <PaginatedDiscoveryResults
              key={`${tab}:${query}`}
              initialData={data}
              category={tab}
              query={query}
              campusId={university.id}
            />
          </section>
        )}
      </div>
      <aside className={styles.sidebar}>
        <div className={styles.sideIntro}>
          <Building2 size={19} strokeWidth={1.4} />
          <h2>
            Your campus.
            <br />
            More connected.
          </h2>
          <p>
            Discover what people are sharing, meet fellow students, and find
            your next useful resource.
          </p>
        </div>
        <div className={styles.sideSection}>
          <span className={styles.eyebrow}>AROUND CAMPUS</span>
          <ul className={styles.departmentList}>
            {departments.slice(0, 7).map(({ department }) => (
              <li key={department.id}>{department.name}</li>
            ))}
          </ul>
          <Link className={styles.loadMore} href={`${href}?tab=about`}>
            Explore departments <ArrowUpRight size={14} />
          </Link>
        </div>
        <div className={styles.sideFooter}>
          <Link href="/student/search?tab=universities">
            Discover other universities <ArrowUpRight size={14} />
          </Link>
        </div>
      </aside>
    </div>
  );
}
