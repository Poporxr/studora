"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Dialog } from "radix-ui";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Eye,
  FileText,
} from "lucide-react";
import { StudentAvatar } from "./student-avatar";
import type {
  StudentSearchCourse,
  StudentSearchPerson,
  StudentSearchResource,
  StudentSearchUniversity,
} from "./student-search-types";
import styles from "./discovery.module.css";

const PostOverview = dynamic(
  () => import("./student-post-page").then((module) => module.StudentPostPage),
  { ssr: false },
);

export function ResourceResults({
  resources,
}: {
  resources: StudentSearchResource[];
}) {
  const [previewId, setPreviewId] = useState<string | null>(null);
  return (
    <>
      <div className={styles.resourceGrid}>
        {resources.map((resource) => (
          <article key={resource.id} className={styles.resource}>
            <Link
              href={resource.href}
              onClick={(event) => {
                if (
                  event.button === 0 &&
                  !event.ctrlKey &&
                  !event.metaKey &&
                  !event.shiftKey &&
                  !event.altKey
                ) {
                  event.preventDefault();
                  setPreviewId(resource.id);
                }
              }}
              className={styles.resourceLink}
              aria-label={`Preview ${resource.title}`}
              aria-haspopup="dialog"
            >
              <div className={styles.preview}>
                {resource.thumbnailUrl ? (
                  <Image
                    src={resource.thumbnailUrl}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 45vw, 240px"
                    className={styles.previewImage}
                  />
                ) : (
                  <div className={styles.paper}>
                    <FileText size={16} strokeWidth={1.5} />
                    <span>{resource.courseCode || resource.type}</span>
                    <strong>{resource.title}</strong>
                    <i />
                    <i />
                    <i />
                  </div>
                )}
                <span className={styles.fileBadge}>{resource.fileType}</span>
                <span className={styles.viewBadge}>
                  <Eye size={13} />
                  {resource.views}
                </span>
              </div>
            </Link>
            <Link href={resource.href}>
              <h3>{resource.title}</h3>
            </Link>
            <p className={styles.resourceMeta}>
              {resource.authorHref ? (
                <Link href={resource.authorHref}>{resource.author}</Link>
              ) : (
                resource.author
              )}{" "}
              <span>· {resource.uploadedAt}</span>
            </p>
            {resource.universityId ? (
              <Link
                className={styles.affiliation}
                href={`/student/university/${resource.universityId}`}
              >
                {resource.university}
              </Link>
            ) : null}
          </article>
        ))}
      </div>
      <Dialog.Root
        open={Boolean(previewId)}
        onOpenChange={(open) => {
          if (!open) setPreviewId(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[85] bg-black/50" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-0 z-[86] overflow-y-auto bg-[var(--student-app-bg)] outline-none md:inset-4 md:rounded-2xl"
          >
            <Dialog.Title className="sr-only">Resource overview</Dialog.Title>
            {previewId ? (
              <PostOverview
                postId={previewId}
                mode="overlay"
                initialCommentsActive={false}
                showRightRail
                onClose={() => setPreviewId(null)}
              />
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

export function PostResults({ posts }: { posts: StudentSearchResource[] }) {
  return (
    <div className={styles.rows}>
      {posts.map((post) => (
        <article className={styles.post} key={post.id}>
          <div className={styles.postByline}>
            <Link
              href={post.authorHref ?? post.href}
              aria-label={`View ${post.author}`}
            >
              <StudentAvatar
                name={post.author}
                initials={post.author.slice(0, 2).toUpperCase()}
                imageUrl={post.authorImageUrl}
                size={30}
              />
            </Link>
            <div>
              <strong>
                {post.authorHref ? (
                  <Link href={post.authorHref}>{post.author}</Link>
                ) : (
                  post.author
                )}
              </strong>
              <p>
                {post.handle} · {post.uploadedAt}
              </p>
            </div>
          </div>
          <Link href={post.href} className={styles.postBody}>
            <h3>{post.title}</h3>
            <p>{post.description}</p>
          </Link>
          <div className={styles.postFooter}>
            {post.universityId ? (
              <Link href={`/student/university/${post.universityId}`}>
                <Building2 size={13} />
                {post.university}
              </Link>
            ) : (
              <span>{post.type}</span>
            )}
            <span>
              <Eye size={14} /> {post.views}
            </span>
            <Link href={post.href}>
              Open conversation <ArrowUpRight size={14} />
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}

export function PeopleResults({ people }: { people: StudentSearchPerson[] }) {
  return (
    <div className={styles.classmates}>
      {people.map((person) => (
        <Link key={person.id} href={person.href} className={styles.classmate}>
          <StudentAvatar
            name={person.name}
            initials={person.avatar}
            imageUrl={person.imageUrl}
            size={32}
          />
          <span>
            <strong>
              {person.name}
              {person.isVerified ? (
                <CheckCircle2 size={11} className={styles.accent} />
              ) : null}
            </strong>
            <small>{person.university}</small>
          </span>
          <ArrowUpRight size={13} />
        </Link>
      ))}
    </div>
  );
}

export function CourseResults({ courses }: { courses: StudentSearchCourse[] }) {
  return (
    <div className={styles.rows}>
      {courses.map((course) => (
        <Link key={course.id} href={course.href} className={styles.course}>
          <span className={styles.courseIcon}>
            <BookOpen size={16} strokeWidth={1.5} />
          </span>
          <div>
            <span className={styles.eyebrow}>{course.code}</span>
            <h3>{course.title}</h3>
            <p>
              {course.department}
              {course.level ? ` · ${course.level}` : ""}
            </p>
          </div>
          <ArrowUpRight size={14} />
        </Link>
      ))}
    </div>
  );
}

export function UniversityResults({
  universities,
}: {
  universities: StudentSearchUniversity[];
}) {
  return (
    <div className={styles.rows}>
      {universities.map((university) => (
        <Link
          href={`/student/university/${university.id}`}
          key={university.id}
          className={styles.universityRow}
        >
          <span className={styles.universityLogo}>
            {university.logoUrl ? (
              <Image
                unoptimized
                src={university.logoUrl}
                width={30}
                height={30}
                alt=""
              />
            ) : (
              <Building2 size={17} strokeWidth={1.5} />
            )}
          </span>
          <div>
            <h3>
              {university.name}
              {university.isVerified ? (
                <CheckCircle2 size={12} className={styles.accent} />
              ) : null}
            </h3>
            <p>
              {[university.shortName, university.location]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <ArrowUpRight size={14} />
        </Link>
      ))}
    </div>
  );
}

export function DiscoveryEmpty({
  title = "Nothing here yet",
  description = "Try a different name, course code, or a broader search.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className={styles.empty}>
      <SearchIllustration />
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

function SearchIllustration() {
  return (
    <span className={styles.emptyIcon}>
      <BookOpen size={20} strokeWidth={1.3} />
    </span>
  );
}
