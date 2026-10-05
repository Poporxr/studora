"use client";

import { useEffect, useRef, useState } from "react";
import type {
  DiscoveryCategory,
  DiscoveryMode,
  StudentSearchPageData,
} from "./student-search-types";
import {
  CourseResults,
  DiscoveryEmpty,
  PeopleResults,
  PostResults,
  ResourceResults,
  UniversityResults,
} from "./discovery-results";
import styles from "./discovery.module.css";

export function PaginatedDiscoveryResults({
  initialData,
  category,
  query = "",
  mode = "for-you",
  campusId,
  excludeFollowing = false,
  paused = false,
}: {
  initialData: StudentSearchPageData;
  category: DiscoveryCategory;
  query?: string;
  mode?: DiscoveryMode;
  campusId?: string;
  excludeFollowing?: boolean;
  paused?: boolean;
}) {
  const [data, setData] = useState(initialData);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const sentinel = useRef<HTMLDivElement>(null);
  const controller = useRef<AbortController | null>(null);
  const inFlight = useRef(false);
  const cursor = data.nextCursors[category];

  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    const element = sentinel.current;
    if (!element || !cursor || status !== "idle" || paused) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) void loadMore();
      },
      { rootMargin: "300px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
    // loadMore reads the current cursor; the in-flight guard prevents duplicate pages.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor, status, paused]);

  async function loadMore() {
    if (!cursor || inFlight.current || paused) return;
    inFlight.current = true;
    setStatus("loading");
    const request = new AbortController();
    controller.current = request;
    const params = new URLSearchParams({
      q: query,
      category,
      cursor,
      mode,
      excludeFollowing: String(excludeFollowing),
    });
    if (campusId) params.set("campusId", campusId);
    try {
      const response = await fetch(`/api/student/search?${params}`, {
        signal: request.signal,
      });
      if (!response.ok) throw new Error("Could not load results");
      const next = (await response.json()) as StudentSearchPageData;
      if (request.signal.aborted) return;
      setData((current) => ({
        ...current,
        resources:
          category === "resources"
            ? [
                ...current.resources,
                ...next.resources.filter(
                  (item) =>
                    !current.resources.some(
                      (existing) => existing.id === item.id,
                    ),
                ),
              ]
            : current.resources,
        posts:
          category === "posts"
            ? [
                ...current.posts,
                ...next.posts.filter(
                  (item) =>
                    !current.posts.some((existing) => existing.id === item.id),
                ),
              ]
            : current.posts,
        people:
          category === "people"
            ? [
                ...current.people,
                ...next.people.filter(
                  (item) =>
                    !current.people.some((existing) => existing.id === item.id),
                ),
              ]
            : current.people,
        courses:
          category === "courses"
            ? [
                ...current.courses,
                ...next.courses.filter(
                  (item) =>
                    !current.courses.some(
                      (existing) => existing.id === item.id,
                    ),
                ),
              ]
            : current.courses,
        universities:
          category === "universities"
            ? [
                ...current.universities,
                ...next.universities.filter(
                  (item) =>
                    !current.universities.some(
                      (existing) => existing.id === item.id,
                    ),
                ),
              ]
            : current.universities,
        nextCursors: {
          ...current.nextCursors,
          [category]: next.nextCursors[category],
        },
      }));
      setStatus("idle");
    } catch {
      if (!request.signal.aborted) setStatus("error");
    } finally {
      inFlight.current = false;
    }
  }
  const empty = data[category].length === 0;
  return (
    <>
      {empty && !cursor ? (
        <DiscoveryEmpty />
      ) : category === "resources" ? (
        <ResourceResults resources={data.resources} />
      ) : category === "posts" ? (
        <PostResults posts={data.posts} />
      ) : category === "people" ? (
        <PeopleResults people={data.people} />
      ) : category === "courses" ? (
        <CourseResults courses={data.courses} />
      ) : (
        <UniversityResults universities={data.universities} />
      )}
      <div ref={sentinel} className={styles.pagination} aria-live="polite">
        {status === "loading" ? (
          <span>Loading more...</span>
        ) : status === "error" ? (
          <button type="button" onClick={() => void loadMore()}>
            Could not load more. Try again
          </button>
        ) : cursor ? (
          <button type="button" onClick={() => void loadMore()}>
            Load more
          </button>
        ) : !empty ? (
          <span>You are all caught up</span>
        ) : null}
      </div>
    </>
  );
}
