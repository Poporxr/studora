"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode, RefObject } from "react";
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  Flame,
  Search,
  TrendingUp,
  X,
} from "lucide-react";

import { StudentNotificationsTrigger } from "./student-notifications";
import type {
  StudentSearchCourse,
  StudentSearchPageData,
  StudentSearchPerson,
  StudentSearchResource,
} from "./student-search-types";

const RECENT_SEARCHES_KEY = "studora:student-search:recent";
const SEARCH_TABS = ["top", "resources", "courses", "people"] as const;

type SearchTab = (typeof SEARCH_TABS)[number];

function normalizeQuery(value: string) {
  return value.trim().toLowerCase();
}

function matchesText(query: string, values: Array<string | undefined>) {
  if (!query) return true;
  return values.some((value) => value?.toLowerCase().includes(query));
}

function formatCount(value: number, label: string) {
  return `${value.toLocaleString()} ${value === 1 ? label : `${label}s`}`;
}

function isSearchTab(value: string): value is SearchTab {
  return SEARCH_TABS.includes(value as SearchTab);
}

export function StudentSearchClient({
  data,
  initialQuery,
  initialTab,
}: {
  data: StudentSearchPageData;
  initialQuery: string;
  initialTab: string;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const wasShowingResultsRef = useRef(false);

  const [query, setQuery] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<SearchTab>(
    isSearchTab(initialTab) ? initialTab : "top",
  );
  const [recentSearches, setRecentSearches] = useState<string[]>(
    data.fallbackRecentSearches,
  );

  const normalizedQuery = normalizeQuery(query);
  const hasQuery = normalizedQuery.length > 0;

  const filteredResources = useMemo(() => {
    return data.resources.filter((resource) =>
      matchesText(normalizedQuery, [
        resource.title,
        resource.description,
        resource.type,
        resource.courseCode,
        resource.courseTitle,
        resource.department,
        resource.author,
        ...resource.tags,
      ]),
    );
  }, [data.resources, normalizedQuery]);

  const filteredCourses = useMemo(() => {
    return data.courses.filter((course) =>
      matchesText(normalizedQuery, [
        course.code,
        course.title,
        course.department,
        course.level,
      ]),
    );
  }, [data.courses, normalizedQuery]);

  const filteredPeople = useMemo(() => {
    return data.people.filter((person) =>
      matchesText(normalizedQuery, [
        person.name,
        person.handle,
        person.role,
        person.meta,
      ]),
    );
  }, [data.people, normalizedQuery]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      try {
        const stored = window.localStorage.getItem(RECENT_SEARCHES_KEY);
        if (!stored) return;

        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setRecentSearches(
            parsed
              .filter((item): item is string => typeof item === "string")
              .slice(0, 6),
          );
        }
      } catch {
        setRecentSearches(data.fallbackRecentSearches);
      }
    }, 0);

    return () => window.clearTimeout(timeout);
  }, [data.fallbackRecentSearches]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const params = new URLSearchParams();
      const pathname = window.location.pathname;

      if (query.trim()) params.set("q", query.trim());
      if (activeTab !== "top") params.set("tab", activeTab);

      const nextUrl =
        params.size > 0 ? `${pathname}?${params.toString()}` : pathname;

      window.history.replaceState(window.history.state, "", nextUrl);
    }, 180);

    return () => window.clearTimeout(timeout);
  }, [activeTab, query]);

  useLayoutEffect(() => {
    if (!hasQuery || wasShowingResultsRef.current) {
      wasShowingResultsRef.current = hasQuery;
      return;
    }

    inputRef.current?.closest("main")?.scrollTo({
      top: 0,
      left: 0,
      behavior: "auto",
    });
    wasShowingResultsRef.current = hasQuery;
  }, [hasQuery]);

  function rememberSearch(value: string) {
    const cleanValue = value.trim();
    if (!cleanValue) return;

    const nextSearches = [
      cleanValue,
      ...recentSearches.filter(
        (item) => item.toLowerCase() !== cleanValue.toLowerCase(),
      ),
    ].slice(0, 6);

    setRecentSearches(nextSearches);
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(nextSearches));
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    rememberSearch(query);
    inputRef.current?.blur();
  }

  function selectRecentSearch(value: string) {
    setQuery(value);
    setActiveTab("top");
    rememberSearch(value);
    inputRef.current?.focus();
  }

  function removeRecentSearch(value: string) {
    const nextSearches = recentSearches.filter((item) => item !== value);
    setRecentSearches(nextSearches);
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(nextSearches));
  }

  function clearRecentSearches() {
    setRecentSearches([]);
    window.localStorage.removeItem(RECENT_SEARCHES_KEY);
  }

  function clearQuery() {
    setQuery("");
    setActiveTab("top");
    inputRef.current?.focus();
  }

  return (
    <div className="-mx-4 min-h-[calc(100dvh-5rem)] bg-[var(--student-shell)] pb-6 sm:-mx-5 md:mx-0 md:min-h-0 md:bg-transparent">
      {hasQuery ? (
        <SearchResultsView
          query={query}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onQueryChange={setQuery}
          onBack={clearQuery}
          onClear={clearQuery}
          onSubmit={submitSearch}
          inputRef={inputRef}
          resources={filteredResources}
          courses={filteredCourses}
          people={filteredPeople}
        />
      ) : (
        <SearchHomeView
          query={query}
          onQueryChange={setQuery}
          onSubmit={submitSearch}
          inputRef={inputRef}
          trending={data.trending}
          recentSearches={recentSearches}
          onSelectRecent={selectRecentSearch}
          onRemoveRecent={removeRecentSearch}
          onClearRecent={clearRecentSearches}
          resources={data.resources}
          courses={data.courses}
        />
      )}
    </div>
  );
}

function SearchHomeView({
  query,
  onQueryChange,
  onSubmit,
  inputRef,
  trending,
  recentSearches,
  onSelectRecent,
  onRemoveRecent,
  onClearRecent,
  resources,
  courses,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  trending: StudentSearchPageData["trending"];
  recentSearches: string[];
  onSelectRecent: (value: string) => void;
  onRemoveRecent: (value: string) => void;
  onClearRecent: () => void;
  resources: StudentSearchResource[];
  courses: StudentSearchCourse[];
}) {
  return (
    <div className="px-4 pb-4 sm:px-6 md:px-0">
      <header className="sticky top-0 z-30 -mx-4 border-b border-[var(--student-border)] bg-[var(--student-shell)]/95 px-4 pt-0 backdrop-blur-xl sm:-mx-6 sm:px-6 md:static md:mx-0 md:border-b-0 md:bg-transparent md:px-0">
        <div className="flex h-16 items-center justify-between gap-4">
          <h1 className="text-[30px] font-semibold leading-none tracking-tight text-[var(--student-text)]">
            Search
          </h1>

          <StudentNotificationsTrigger
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
            iconClassName="h-[22px] w-[22px]"
            dotClassName="absolute right-[7px] top-[7px] h-2 w-2 rounded-full bg-indigo-500"
            srLabel="Open notifications"
          />
        </div>

        <div className="pb-3 md:pb-0">
          <SearchForm
            query={query}
            onQueryChange={onQueryChange}
            onSubmit={onSubmit}
            inputRef={inputRef}
            placeholder="Search materials, courses, topics..."
          />
        </div>
      </header>

      <div className="space-y-7 pt-5 md:pt-6">
        <SearchSection
          title="Trending in Your University"
          action="See all"
        >
          <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 no-scrollbar sm:-mx-6 sm:px-6 md:mx-0 md:px-0">
            {trending.map((item, index) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onSelectRecent(item.label)}
                className="flex min-h-[82px] w-[200px] shrink-0 items-center gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 py-3 text-left shadow-sm transition hover:border-[var(--student-accent)]/30 hover:bg-[var(--student-surface-alt)]"
              >
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-orange-50 text-orange-600">
                  <Flame className="h-4.5 w-4.5 fill-orange-500 text-orange-500" />
                </span>

                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-bold text-[var(--student-text)]">
                    {item.label}
                  </span>
                  <span className="mt-1 block text-[12px] font-medium text-[var(--student-text-muted)]">
                    #{index + 1} · {item.count}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </SearchSection>

        {recentSearches.length > 0 ? (
          <SearchSection
            title="Recent Searches"
            action="Clear all"
            onAction={onClearRecent}
          >
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((search) => (
                <span
                  key={search}
                  className="inline-flex max-w-full items-center gap-2 rounded-full bg-[var(--student-surface-alt)] px-3 py-2 text-[12px] font-semibold text-[var(--student-text)]"
                >
                  <Clock3 className="h-3.5 w-3.5 shrink-0 text-[var(--student-text-soft)]" />
                  <button
                    type="button"
                    onClick={() => onSelectRecent(search)}
                    className="min-w-0 truncate text-left"
                  >
                    {search}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${search}`}
                    onClick={() => onRemoveRecent(search)}
                    className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[var(--student-text-soft)] hover:text-[var(--student-text)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
          </SearchSection>
        ) : null}

<SearchSection title="Popular Resources" action="See all">
        <div className="divide-y divide-[var(--student-border)] rounded-xl border border-[var(--student-border)] overflow-hidden">
          {resources.slice(0, 4).map((resource) => (
            <ResourceListRow key={resource.id} resource={resource} />
          ))}
        </div>
      </SearchSection>

      <SearchSection title="Suggested Courses" action="See all">
        <div className="-mx-4 flex gap-2.5 overflow-x-auto px-4 pb-2 no-scrollbar sm:-mx-5 sm:px-5 md:mx-0 md:px-0">
          {courses.slice(0, 5).map((course) => (
            <CourseMiniCard key={course.id} course={course} />
          ))}
        </div>
      </SearchSection>
      </div>
    </div>
  );
}

function SearchResultsView({
  query,
  activeTab,
  onTabChange,
  onQueryChange,
  onBack,
  onClear,
  onSubmit,
  inputRef,
  resources,
  courses,
  people,
}: {
  query: string;
  activeTab: SearchTab;
  onTabChange: (tab: SearchTab) => void;
  onQueryChange: (value: string) => void;
  onBack: () => void;
  onClear: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  resources: StudentSearchResource[];
  courses: StudentSearchCourse[];
  people: StudentSearchPerson[];
}) {
  const topResources = resources.slice(0, 4);
  const relatedCourses = courses.slice(0, 4);
  const visibleResources = activeTab === "top" ? topResources : resources;
  const showResources = activeTab === "top" || activeTab === "resources";
  const showCourses = activeTab === "top" || activeTab === "courses";
  const showPeople = activeTab === "people";
  const totalResults = resources.length + courses.length + people.length;

  return (
    <div className="pb-5 pt-28 md:pt-0">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-[var(--student-border)] bg-[var(--student-shell)]/95 px-4 pt-0 backdrop-blur-xl sm:px-6 md:sticky md:inset-auto md:z-30 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8">
        <div className="flex h-16 items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to search"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={2.1} />
          </button>

          <SearchForm
            query={query}
            onQueryChange={onQueryChange}
            onSubmit={onSubmit}
            onClear={onClear}
            inputRef={inputRef}
            placeholder="Search"
            compact
          />
        </div>

        <nav className="grid h-12 grid-cols-4 text-center">
          {SEARCH_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => onTabChange(tab)}
              className={`relative px-1 text-[14px] font-semibold capitalize transition ${
                activeTab === tab
                  ? "text-[var(--student-text)]"
                  : "text-[var(--student-text-muted)] hover:text-[var(--student-text)]"
              }`}
            >
              {tab}
              {activeTab === tab ? (
                <span className="absolute inset-x-5 bottom-0 h-[3px] rounded-full bg-[var(--student-accent)]" />
              ) : null}
            </button>
          ))}
        </nav>
      </header>

      <div className="space-y-6 px-4 pt-5 sm:px-6 md:px-0">
        {totalResults === 0 ? (
          <div className="rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-14 text-center">
            <p className="text-[16px] font-semibold text-[var(--student-text)]">
              No results found
            </p>
            <p className="mt-2 text-[13px] text-[var(--student-text-muted)]">
              Try a course code, resource title, or topic keyword.
            </p>
          </div>
        ) : null}

        {showResources && visibleResources.length > 0 ? (
          <SearchSection title={activeTab === "top" ? "Top Results" : "Resources"}>
            <div className="space-y-3">
              {visibleResources.map((resource) => (
                <SearchResultArticle key={resource.id} resource={resource} />
              ))}
            </div>

            {activeTab === "top" && resources.length > topResources.length ? (
              <button
                type="button"
                onClick={() => onTabChange("resources")}
                className="mt-3 h-11 w-full rounded-[14px] bg-[var(--student-surface-alt)] text-[14px] font-bold text-[var(--student-accent)] transition hover:bg-[var(--student-accent-soft)]"
              >
                View more resources
              </button>
            ) : null}
          </SearchSection>
        ) : null}

        {showCourses && relatedCourses.length > 0 ? (
          <SearchSection
            title={activeTab === "top" ? "Related Courses" : "Courses"}
            action={activeTab === "top" ? "See all" : undefined}
            onAction={() => onTabChange("courses")}
          >
            <div className="space-y-3">
              {(activeTab === "top" ? relatedCourses : courses).map((course) => (
                <CourseWideCard key={course.id} course={course} />
              ))}
            </div>
          </SearchSection>
        ) : null}

        {showPeople ? (
          <SearchSection title="People">
            <div className="space-y-3">
              {people.map((person) => (
                <PersonRow key={person.id} person={person} />
              ))}

              {people.length === 0 ? (
                <p className="py-10 text-center text-[13px] text-[var(--student-text-muted)]">
                  No people matched this search.
                </p>
              ) : null}
            </div>
          </SearchSection>
        ) : null}
      </div>
    </div>
  );
}

function SearchForm({
  query,
  onQueryChange,
  onSubmit,
  inputRef,
  placeholder,
  onClear,
  compact = false,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  placeholder: string;
  onClear?: () => void;
  compact?: boolean;
}) {
  return (
    <form
      onSubmit={onSubmit}
      className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-full bg-[var(--student-surface-alt)] px-4 transition focus-within:ring-2 focus-within:ring-[var(--student-accent-border)] ${
        compact ? "h-11" : "h-12"
      }`}
    >
      <Search className="h-4.5 w-4.5 shrink-0 text-[var(--student-text-soft)]" />

      <input
        ref={inputRef}
        type="text"
        inputMode="search"
        autoComplete="off"
        spellCheck={false}
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent text-[14.5px] font-medium text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-muted)]"
      />

      {query && onClear ? (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear search"
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--student-surface)] text-[var(--student-text-soft)] transition hover:text-[var(--student-text)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </form>
  );
}

function SearchSection({
  title,
  action,
  onAction,
  children,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3.5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-[17px] font-bold tracking-tight text-[var(--student-text)]">
          {title}
        </h2>

        {action ? (
          <button
            type="button"
            onClick={onAction}
            className="text-[12.5px] font-bold text-[var(--student-accent)] transition hover:text-indigo-400"
          >
            {action}
          </button>
        ) : null}
      </div>

      {children}
    </section>
  );
}

function ResourceIcon({ fileType }: { fileType: string }) {
  const normalized = fileType.toUpperCase();
  const isPdf = normalized === "PDF";
  const isSlide = ["PPT", "PPTX"].includes(normalized);

  return (
    <span
      className={`inline-flex h-11 w-10 shrink-0 items-center justify-center rounded-[12px] text-[10px] font-extrabold text-white ${
        isPdf ? "bg-red-500" : isSlide ? "bg-orange-500" : "bg-blue-500"
      }`}
    >
      {normalized}
    </span>
  );
}

function ResourceListRow({ resource }: { resource: StudentSearchResource }) {
  return (
    <Link
      href={resource.href}
      className="group flex items-center gap-3 bg-[var(--student-surface)] px-3.5 py-3 transition hover:bg-[var(--student-surface-alt)]"
    >
      <ResourceIcon fileType={resource.fileType} />
      <span className="min-w-0 flex-1">
        <span className="block line-clamp-1 text-[13px] font-semibold text-[var(--student-text)] group-hover:text-[var(--student-accent)]">
          {resource.title}
        </span>
        <span className="mt-0.5 block truncate text-[11px] text-[var(--student-text-muted)]">
          {resource.department}
        </span>
      </span>
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--student-text-muted)]">
        <TrendingUp className="h-3.5 w-3.5 text-[var(--student-accent)]" />
        {resource.views}
      </span>
    </Link>
  );
}

function CourseMiniCard({ course }: { course: StudentSearchCourse }) {
  return (
    <Link
      href={course.href}
      className="flex min-h-[100px] w-[200px] shrink-0 flex-col justify-between rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] p-3.5 transition hover:border-[var(--student-accent-border)]"
    >
      <span className="inline-flex h-8 w-auto max-w-fit items-center justify-center rounded-md bg-[var(--student-accent)] px-2 text-[12px] font-extrabold text-white">
        {course.code}
      </span>
      <span className="mt-2 block line-clamp-2 text-[13px] font-semibold leading-5 text-[var(--student-text)]">
        {course.title}
      </span>
      <span className="mt-1.5 block text-[11px] text-[var(--student-text-muted)]">
        {formatCount(course.resources, "resource")}
      </span>
    </Link>
  );
}

function SearchResultArticle({ resource }: { resource: StudentSearchResource }) {
  return (
    <article className="rounded-[17px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 py-3.5 shadow-sm transition hover:border-[var(--student-accent)]/25 hover:bg-[var(--student-surface-alt)]">
      <Link href={resource.href} className="group flex items-start gap-3">
        <ResourceIcon fileType={resource.fileType} />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="line-clamp-2 text-[14.5px] font-bold leading-snug text-[var(--student-text)] group-hover:text-[var(--student-accent)]">
                {resource.title}
              </h3>

              <p className="mt-1 line-clamp-2 text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                {resource.description}
              </p>
            </div>

            <Bookmark className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[var(--student-text-muted)]" />
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {resource.courseCode ? (
              <span className="rounded-full bg-[var(--student-accent-soft)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--student-accent)]">
                {resource.courseCode}
              </span>
            ) : null}

            {resource.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-[var(--student-surface-alt)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--student-text-muted)]"
              >
                {tag}
              </span>
            ))}

            <span className="text-[11px] text-[var(--student-text-soft)]">
              {resource.size}
              {resource.pages ? ` · ${resource.pages}` : ""}
            </span>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0 truncate text-[11.5px] font-medium text-[var(--student-text-muted)]">
              {resource.author} · {resource.uploadedAt}
            </div>

            <div className="flex shrink-0 items-center gap-3 text-[11.5px] font-semibold text-[var(--student-text-muted)]">
              <span className="inline-flex items-center gap-1">
                <Eye className="h-3.5 w-3.5" />
                {resource.views}
              </span>

              <span className="inline-flex items-center gap-1">
                <Download className="h-3.5 w-3.5" />
                {resource.downloads}
              </span>
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}

function CourseWideCard({ course }: { course: StudentSearchCourse }) {
  return (
    <Link
      href={course.href}
      className="flex items-center gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 py-3 shadow-sm transition hover:border-[var(--student-accent)]/25 hover:bg-[var(--student-surface-alt)]"
    >
      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[var(--student-accent)] px-2 text-center text-[12px] font-extrabold leading-3 text-white">
        {course.code}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-bold text-[var(--student-text)]">
          {course.title}
        </span>

        <span className="mt-0.5 block truncate text-[12px] font-medium text-[var(--student-text-muted)]">
          {course.department}
        </span>

        <span className="mt-0.5 block text-[11.5px] font-semibold text-[var(--student-text-muted)]">
          {formatCount(course.resources, "resource")} · {formatCount(course.active, "active")}
        </span>
      </span>
    </Link>
  );
}

function PersonRow({ person }: { person: StudentSearchPerson }) {
  return (
    <article className="flex items-center gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 py-3 shadow-sm">
      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[12px] font-extrabold text-white">
        {person.avatar}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-bold text-[var(--student-text)]">
          {person.name}
        </span>

        <span className="mt-0.5 block truncate text-[12px] font-medium text-[var(--student-text-muted)]">
          {person.handle} · {person.role}
        </span>
      </span>

      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--student-accent-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--student-accent)]">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {person.meta}
      </span>
    </article>
  );
}
