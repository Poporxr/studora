"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Search, X } from "lucide-react";
import { StudentAccountMenuTrigger } from "./student-account-drawer";
import {
  CourseResults,
  PeopleResults,
  PostResults,
  ResourceResults,
  UniversityResults,
  DiscoveryEmpty,
} from "./discovery-results";
import { PaginatedDiscoveryResults } from "./discovery-pagination";
import type {
  DiscoveryCategory,
  DiscoveryMode,
  StudentSearchPageData,
} from "./student-search-types";
import {
  readDiscoveryCache,
  writeDiscoveryCache,
} from "@/lib/student-discovery-cache";
import styles from "./discovery.module.css";

const categories: DiscoveryCategory[] = [
  "resources",
  "posts",
  "people",
  "courses",
  "universities",
];
const modes: DiscoveryMode[] = ["for-you", "trending", "university"];
const RECENT_KEY = "studora:student-search:recent";
export function StudentSearchClient({
  data,
  viewerId,
  initialQuery,
  initialTab,
  initialMode = "for-you",
  initialSearchOpen = Boolean(initialQuery) || initialTab !== "top",
}: {
  data: StudentSearchPageData;
  viewerId: string;
  initialQuery: string;
  initialTab: string;
  initialMode?: DiscoveryMode;
  initialSearchOpen?: boolean;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [searchOpen, setSearchOpen] = useState(initialSearchOpen);
  const [mode, setMode] = useState<DiscoveryMode>(initialMode);
  const [tab, setTab] = useState<DiscoveryCategory | "top">(
    categories.includes(initialTab as DiscoveryCategory)
      ? (initialTab as DiscoveryCategory)
      : "top",
  );
  const [classmatesOnly, setClassmatesOnly] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [retry, setRetry] = useState(0);
  const [failure, setFailure] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const term = query.trim();
  const requestKey = `${searchOpen}:${mode}:${term}:${classmatesOnly}`;
  const [result, setResult] = useState({ key: requestKey, data });
  const cached =
    result.key !== requestKey ? readDiscoveryCache(viewerId, requestKey) : null;
  const loading =
    result.key !== requestKey && !cached && failure !== requestKey;
  useEffect(() => {
    writeDiscoveryCache(viewerId, result.key, result.data);
  }, [viewerId, result]);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const value: unknown = JSON.parse(
          localStorage.getItem(RECENT_KEY) || "[]",
        );
        if (Array.isArray(value))
          setRecent(
            value
              .filter((item): item is string => typeof item === "string")
              .slice(0, 6),
          );
      } catch {}
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (result.key === requestKey && retry === 0) return;
    const controller = new AbortController();
    const timer = setTimeout(
      async () => {
        const params = new URLSearchParams({
          q: term,
          mode: searchOpen ? "for-you" : mode,
          excludeFollowing: String(!searchOpen || classmatesOnly),
        });
        try {
          const response = await fetch(`/api/student/search?${params}`, {
            signal: controller.signal,
          });
          if (!response.ok) throw new Error("Search unavailable");
          const next = (await response.json()) as StudentSearchPageData;
          if (!controller.signal.aborted) {
            writeDiscoveryCache(viewerId, requestKey, next);
            setResult({ key: requestKey, data: next });
            setFailure(null);
            setRetry(0);
          }
        } catch {
          if (!controller.signal.aborted) setFailure(requestKey);
        }
      },
      term ? 300 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    requestKey,
    result.key,
    retry,
    term,
    mode,
    searchOpen,
    classmatesOnly,
    viewerId,
  ]);
  useEffect(() => {
    const params = new URLSearchParams();
    if (searchOpen) {
      params.set("tab", tab);
      if (term) params.set("q", term);
    } else if (mode !== "for-you") params.set("mode", mode);
    window.history.replaceState(
      window.history.state,
      "",
      `/student/search${params.size ? `?${params}` : ""}`,
    );
  }, [searchOpen, tab, term, mode]);

  function remember(value: string) {
    if (!value.trim()) return;
    const next = [
      value.trim(),
      ...recent.filter(
        (item) => item.toLowerCase() !== value.trim().toLowerCase(),
      ),
    ].slice(0, 6);
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {}
  }
  function openCategory(category: DiscoveryCategory) {
    if (!searchOpen) {
      setClassmatesOnly(category === "people");
      setSearchOpen(true);
    }
    setTab(category);
    setFailure(null);
  }
  const visible = cached ?? result.data;
  const hasResults = categories.some(
    (category) => visible[category].length > 0,
  );
  return (
    <div
      className={`${styles.discovery} ${searchOpen ? styles.searchOnly : ""}`}
    >
      <div className={styles.main}>
        <header className={styles.searchHeader}>
          <div className={styles.titleRow}>
            <h1>{searchOpen ? "Search" : "Explore"}</h1>
            <div className={styles.mobileAccount}>
              <StudentAccountMenuTrigger />
            </div>
          </div>
          {searchOpen ? (
            <div className={styles.searchComposer}>
              <button
                className={styles.backSearch}
                type="button"
                aria-label="Close search"
                onClick={() => {
                  setSearchOpen(false);
                  setQuery("");
                  setTab("top");
                  setFailure(null);
                }}
              >
                <ArrowLeft size={17} />
              </button>
              <form
                role="search"
                className={styles.searchBox}
                onSubmit={(event) => {
                  event.preventDefault();
                  remember(term);
                  input.current?.blur();
                }}
              >
                <Search size={16} />
                <input
                  autoFocus
                  ref={input}
                  value={query}
                  maxLength={160}
                  aria-label="Search Studora"
                  placeholder="People, resources, courses, universities"
                  onChange={(event) => {
                    setClassmatesOnly(false);
                    setQuery(event.target.value);
                    setFailure(null);
                  }}
                />
                {query ? (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setQuery("");
                      setFailure(null);
                      input.current?.focus();
                    }}
                  >
                    <X size={14} />
                  </button>
                ) : null}
              </form>
            </div>
          ) : (
            <button
              type="button"
              className={`${styles.searchBox} ${styles.searchTrigger}`}
              onClick={() => {
                setClassmatesOnly(false);
                setSearchOpen(true);
                setQuery("");
                setTab("top");
                setFailure(null);
              }}
            >
              <Search size={16} />
              <span>Search Studora</span>
            </button>
          )}
        </header>
        <nav
          className={`${styles.tabs} ${styles.searchTabs}`}
          aria-label={searchOpen ? "Search categories" : "Discovery feeds"}
        >
          {searchOpen
            ? (["top", ...categories] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-current={tab === value ? "page" : undefined}
                  onClick={() => setTab(value)}
                >
                  {value === "top"
                    ? "Overview"
                    : value[0].toUpperCase() + value.slice(1)}
                </button>
              ))
            : modes.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-current={mode === value ? "page" : undefined}
                  onClick={() => {
                    setMode(value);
                    setFailure(null);
                  }}
                >
                  {value === "for-you"
                    ? "For you"
                    : value === "trending"
                      ? "Trending"
                      : "My university"}
                </button>
              ))}
        </nav>
        {searchOpen && !term && recent.length ? (
          <div className={styles.recent}>
            <div className={styles.sectionHeading}>
              <h2>Recent searches</h2>
              <button
                type="button"
                onClick={() => {
                  setRecent([]);
                  try {
                    localStorage.removeItem(RECENT_KEY);
                  } catch {}
                }}
              >
                Clear
              </button>
            </div>
            <div className={styles.chips}>
              {recent.map((value) => (
                <button
                  type="button"
                  key={value}
                  onClick={() => {
                    setQuery(value);
                    setFailure(null);
                  }}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div aria-live="polite" aria-busy={loading}>
          {loading && hasResults ? (
            <p className={styles.refreshStatus} role="status">
              Updating results...
            </p>
          ) : null}
          {failure === requestKey && hasResults ? (
            <p className={styles.refreshStatus}>
              Could not refresh. Showing saved results.{" "}
              <button
                type="button"
                onClick={() => {
                  setFailure(null);
                  setRetry((value) => value + 1);
                }}
              >
                Retry
              </button>
            </p>
          ) : null}
          {loading && !hasResults ? (
            <div className={styles.loading}>
              <span>Finding your next discovery...</span>
              <div className={styles.skeletonGrid}>
                {[0, 1, 2, 3].map((value) => (
                  <div key={value} />
                ))}
              </div>
            </div>
          ) : failure === requestKey && !hasResults ? (
            <div className={styles.empty}>
              <h2>Could not load results</h2>
              <button
                type="button"
                className={styles.outlineButton}
                onClick={() => {
                  setFailure(null);
                  setRetry((value) => value + 1);
                }}
              >
                Try again
              </button>
            </div>
          ) : searchOpen && tab !== "top" ? (
            <section className={styles.section}>
              <PaginatedDiscoveryResults
                key={`${requestKey}:${tab}:${cached ? "cached" : result.key}`}
                paused={loading || failure === requestKey}
                initialData={visible}
                category={tab}
                query={term}
                excludeFollowing={classmatesOnly}
              />
            </section>
          ) : (
            <>
              {visible.people.length ? (
                <section className={styles.section}>
                  <Heading
                    title={searchOpen ? "People" : "Find your coursemate"}
                    onClick={() => openCategory("people")}
                  />
                  <PeopleResults people={visible.people.slice(0, 4)} />
                </section>
              ) : null}
              {searchOpen ? (
                <>
                  {visible.resources.length ? (
                    <section className={styles.section}>
                      <Heading
                        title="Resources"
                        onClick={() => setTab("resources")}
                      />
                      <ResourceResults
                        resources={visible.resources.slice(0, 6)}
                      />
                    </section>
                  ) : null}
                  {visible.posts.length ? (
                    <section className={styles.section}>
                      <Heading
                        title="Conversations"
                        onClick={() => setTab("posts")}
                      />
                      <PostResults posts={visible.posts.slice(0, 3)} />
                    </section>
                  ) : null}
                  {visible.courses.length ? (
                    <section className={styles.section}>
                      <Heading
                        title="Courses"
                        onClick={() => setTab("courses")}
                      />
                      <CourseResults courses={visible.courses.slice(0, 3)} />
                    </section>
                  ) : null}
                  {visible.universities.length ? (
                    <section className={styles.section}>
                      <Heading
                        title="Universities"
                        onClick={() => setTab("universities")}
                      />
                      <UniversityResults
                        universities={visible.universities.slice(0, 3)}
                      />
                    </section>
                  ) : null}
                  {!categories.some((category) => visible[category].length) ? (
                    <DiscoveryEmpty title="No matches yet" />
                  ) : null}
                </>
              ) : (
                <>
                  {visible.posts.length ? (
                    <section className={styles.section}>
                      <Heading
                        title="Campus conversations"
                        onClick={() => openCategory("posts")}
                      />
                      <PostResults posts={visible.posts.slice(0, 3)} />
                    </section>
                  ) : null}
                  {visible.courses.length ? (
                    <section className={styles.section}>
                      <Heading
                        title="Explore courses"
                        onClick={() => openCategory("courses")}
                      />
                      <CourseResults courses={visible.courses.slice(0, 3)} />
                    </section>
                  ) : null}
                  <section className={styles.section}>
                    <div className={styles.sectionHeading}>
                      <h2>
                        {mode === "trending"
                          ? "Trending resources"
                          : mode === "university"
                            ? "From your university"
                            : "Worth a look"}
                      </h2>
                    </div>
                    <PaginatedDiscoveryResults
                      key={`${requestKey}:${cached ? "cached" : result.key}`}
                      paused={loading || failure === requestKey}
                      initialData={visible}
                      category="resources"
                      mode={mode}
                      excludeFollowing
                    />
                  </section>
                </>
              )}
            </>
          )}
        </div>
      </div>
      {!searchOpen ? (
        <aside className={styles.sidebar}>
          <div className={styles.sideIntro}>
            <h2>Your student world.</h2>
            <p>
              Start close to home. Discover ideas and people from everywhere.
            </p>
          </div>
          <div className={styles.sideSection}>
            <span className={styles.eyebrow}>EXPLORE CAMPUSES</span>
            <UniversityResults
              universities={visible.universities.slice(0, 3)}
            />
          </div>
        </aside>
      ) : null}
    </div>
  );
}
function Heading({ title, onClick }: { title: string; onClick: () => void }) {
  return (
    <div className={styles.sectionHeading}>
      <h2>{title}</h2>
      <button type="button" onClick={onClick}>
        See all <ArrowRight size={12} />
      </button>
    </div>
  );
}
