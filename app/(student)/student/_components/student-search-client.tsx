"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode, RefObject } from "react";
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  Flame,
  GraduationCap,
  Search,
  School,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";

import {
  clampRateLimitedInput,
  clientRateLimitedFetch,
} from "@/lib/client-rate-limit";
import { ExpandableDescription } from "./expandable-description";
import { StudentAccountMenuTrigger } from "./student-account-drawer";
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

  const [query, setQuery] = useState(initialQuery);
  const [searchFocused, setSearchFocused] = useState(Boolean(initialQuery));
  const [activeTab, setActiveTab] = useState<SearchTab>(
    isSearchTab(initialTab) ? initialTab : "top",
  );
  const [recentSearches, setRecentSearches] = useState<string[]>(
    data.fallbackRecentSearches,
  );
  const [searchData, setSearchData] = useState(data);
  const [isSearching, setIsSearching] = useState(false);

  const normalizedQuery = normalizeQuery(query);
  const hasQuery = normalizedQuery.length > 0;
  const searchActive = searchFocused || hasQuery;
  const visibleData = hasQuery ? searchData : data;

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
    if (!hasQuery) {
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setIsSearching(true);

      try {
        const response = await clientRateLimitedFetch(
          `/api/student/search?q=${encodeURIComponent(query.trim())}`,
          {
            signal: controller.signal,
            headers: { Accept: "application/json" },
          },
          {
            dedupe: true,
            key: `student-search:${normalizedQuery}`,
            limit: 12,
            minIntervalMs: 250,
            windowMs: 10_000,
          },
        );

        if (!response.ok) {
          throw new Error("Search request failed");
        }

        const nextData = (await response.json()) as StudentSearchPageData;
        setSearchData(nextData);
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setSearchData({
            ...data,
            resources: [],
            courses: [],
            people: [],
          });
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 320);

    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [data, hasQuery, normalizedQuery, query]);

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
    window.localStorage.setItem(
      RECENT_SEARCHES_KEY,
      JSON.stringify(nextSearches),
    );
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!query.trim()) {
      setSearchFocused(true);
      inputRef.current?.focus();
      return;
    }

    rememberSearch(query);
    setSearchFocused(true);
    inputRef.current?.blur();
  }

  function selectSearchValue(value: string) {
    setQuery(value);
    setActiveTab("top");
    setSearchFocused(true);
    rememberSearch(value);

    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }

  function removeRecentSearch(value: string) {
    const nextSearches = recentSearches.filter((item) => item !== value);
    setRecentSearches(nextSearches);
    window.localStorage.setItem(
      RECENT_SEARCHES_KEY,
      JSON.stringify(nextSearches),
    );
  }

  function clearRecentSearches() {
    setRecentSearches([]);
    window.localStorage.removeItem(RECENT_SEARCHES_KEY);
  }

  function clearQuery() {
    setQuery("");
    setActiveTab("top");
    setIsSearching(false);
    setSearchFocused(true);

    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }

  function closeSearchMode() {
    setQuery("");
    setActiveTab("top");
    setIsSearching(false);
    setSearchFocused(false);
    inputRef.current?.blur();
  }

  function handleQueryChange(value: string) {
    setQuery(value);
    setSearchFocused(true);

    if (!value.trim() && activeTab !== "top") {
      setActiveTab("top");
    }

    if (!value.trim()) {
      setIsSearching(false);
    }
  }

  return (
    <div className="student-search-theme -mx-4 min-h-[calc(100dvh-5rem)] bg-[var(--student-app-bg)] pb-6 sm:-mx-5 md:mx-0 md:min-h-0">
      <SearchChrome
        query={query}
        activeTab={activeTab}
        searchActive={searchActive}
        hasQuery={hasQuery}
        onTabChange={setActiveTab}
        onQueryChange={handleQueryChange}
        onFocus={() => setSearchFocused(true)}
        onBack={closeSearchMode}
        onClear={clearQuery}
        onSubmit={submitSearch}
        inputRef={inputRef}
      />

      <SearchBody
        searchActive={searchActive}
        hasQuery={hasQuery}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        trending={data.trending}
        recentSearches={recentSearches}
        onSelectSearch={selectSearchValue}
        onRemoveRecent={removeRecentSearch}
        onClearRecent={clearRecentSearches}
        resources={visibleData.resources}
        courses={visibleData.courses}
        people={visibleData.people}
        isSearching={isSearching}
      />
    </div>
  );
}

function SearchChrome({
  query,
  activeTab,
  searchActive,
  hasQuery,
  onTabChange,
  onQueryChange,
  onFocus,
  onBack,
  onClear,
  onSubmit,
  inputRef,
}: {
  query: string;
  activeTab: SearchTab;
  searchActive: boolean;
  hasQuery: boolean;
  onTabChange: (tab: SearchTab) => void;
  onQueryChange: (value: string) => void;
  onFocus: () => void;
  onBack: () => void;
  onClear: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-[var(--student-border)] bg-[var(--student-shell)] px-4 backdrop-blur-xl sm:px-6 md:static md:inset-auto md:z-30 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8">
      <div className="flex h-[56px] items-center gap-2.5">
        {searchActive ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to search home"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={2.1} />
          </button>
        ) : null}

        <SearchForm
          query={query}
          onQueryChange={onQueryChange}
          onSubmit={onSubmit}
          onClear={hasQuery ? onClear : undefined}
          onFocus={onFocus}
          inputRef={inputRef}
          placeholder="Search materials, courses, topics..."
          compact={searchActive}
        />

        {!searchActive ? (
          <StudentAccountMenuTrigger
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] transition hover:bg-[var(--student-surface-alt)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)] md:hidden"
            imageClassName="h-9 w-9 rounded-full object-cover"
            fallbackClassName="h-9 w-9 rounded-full"
          />
        ) : null}
      </div>

      {hasQuery ? (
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
      ) : null}
    </header>
  );
}

function SearchBody({
  searchActive,
  hasQuery,
  activeTab,
  onTabChange,
  trending,
  recentSearches,
  onSelectSearch,
  onRemoveRecent,
  onClearRecent,
  resources,
  courses,
  people,
  isSearching,
}: {
  searchActive: boolean;
  hasQuery: boolean;
  activeTab: SearchTab;
  onTabChange: (tab: SearchTab) => void;
  trending: StudentSearchPageData["trending"];
  recentSearches: string[];
  onSelectSearch: (value: string) => void;
  onRemoveRecent: (value: string) => void;
  onClearRecent: () => void;
  resources: StudentSearchResource[];
  courses: StudentSearchCourse[];
  people: StudentSearchPerson[];
  isSearching: boolean;
}) {
  const showHome = !searchActive;
  const showEmptySearch = searchActive && !hasQuery;
  const showResults = hasQuery;

  return (
    <div
      className={`px-4 transition-[padding] duration-200 sm:px-6 md:px-0 ${
        showResults
          ? "space-y-6 pb-5 pt-28 md:pt-6"
          : "space-y-7 pb-4 pt-20 md:pt-6"
      }`}
    >
      <div className={showHome ? "block" : "hidden"}>
        <SearchHomeView
          trending={trending}
          resources={resources}
          courses={courses}
          onSelectSearch={onSelectSearch}
        />
      </div>

      <div className={showEmptySearch ? "block" : "hidden"}>
        <SearchEmptyActiveView
          recentSearches={recentSearches}
          trending={trending}
          onSelectSearch={onSelectSearch}
          onRemoveRecent={onRemoveRecent}
          onClearRecent={onClearRecent}
        />
      </div>

      <div className={showResults ? "block" : "hidden"}>
        <SearchResultsView
          activeTab={activeTab}
          onTabChange={onTabChange}
          resources={resources}
          courses={courses}
          people={people}
          isSearching={isSearching}
        />
      </div>
    </div>
  );
}

function SearchHomeView({
  trending,
  resources,
  courses,
  onSelectSearch,
}: {
  trending: StudentSearchPageData["trending"];
  resources: StudentSearchResource[];
  courses: StudentSearchCourse[];
  onSelectSearch: (value: string) => void;
}) {
  return (
    <div className="space-y-7">
      <SearchSection title="Trending in Your University" action="See all">
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 no-scrollbar sm:-mx-6 sm:px-6 md:mx-0 md:px-0">
          {trending.map((item, index) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onSelectSearch(item.label)}
              className="flex min-h-[82px] w-[200px] shrink-0 items-center gap-3 rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 py-3 text-left transition hover:border-[var(--student-border-strong)] hover:bg-[var(--student-surface-alt)]"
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

      <SearchSection title="Popular Resources" action="See all">
        <div className="overflow-hidden rounded-xl border border-[var(--student-border)]">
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
  );
}

function SearchEmptyActiveView({
  recentSearches,
  trending,
  onSelectSearch,
  onRemoveRecent,
  onClearRecent,
}: {
  recentSearches: string[];
  trending: StudentSearchPageData["trending"];
  onSelectSearch: (value: string) => void;
  onRemoveRecent: (value: string) => void;
  onClearRecent: () => void;
}) {
  return (
    <div className="space-y-7">
      {recentSearches.length > 0 ? (
        <SearchSection
          title="Recent Searches"
          action="Clear all"
          onAction={onClearRecent}
        >
          <div className="overflow-hidden rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)]">
            {recentSearches.map((search) => (
              <div
                key={search}
                className="flex items-center gap-3 border-b border-[var(--student-border)] px-3 py-2.5 last:border-b-0"
              >
                <button
                  type="button"
                  onClick={() => onSelectSearch(search)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--student-surface-alt)] text-[var(--student-text-soft)]">
                    <Clock3 className="h-4 w-4" />
                  </span>

                  <span className="min-w-0 truncate text-[14px] font-semibold text-[var(--student-text)]">
                    {search}
                  </span>
                </button>

                <button
                  type="button"
                  aria-label={`Remove ${search}`}
                  onClick={() => onRemoveRecent(search)}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--student-text-soft)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </SearchSection>
      ) : (
        <div className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-5 py-10 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
            <Search className="h-5 w-5" />
          </span>

          <p className="mt-4 text-[15px] font-extrabold text-[var(--student-text)]">
            Search your study space
          </p>

          <p className="mx-auto mt-2 max-w-[280px] text-[13px] leading-5 text-[var(--student-text-muted)]">
            Find PDFs, course materials, past questions, topics, lecturers, or
            course codes.
          </p>
        </div>
      )}

      <SearchSection title="Try searching">
        <div className="flex flex-wrap gap-2">
          {trending.slice(0, 6).map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onSelectSearch(item.label)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--student-surface-alt)] px-3 py-2 text-[12px] font-bold text-[var(--student-text)] transition hover:bg-[var(--student-accent-soft)] hover:text-[var(--student-accent)]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {item.label}
            </button>
          ))}
        </div>
      </SearchSection>
    </div>
  );
}

function SearchResultsView({
  activeTab,
  onTabChange,
  resources,
  courses,
  people,
  isSearching,
}: {
  activeTab: SearchTab;
  onTabChange: (tab: SearchTab) => void;
  resources: StudentSearchResource[];
  courses: StudentSearchCourse[];
  people: StudentSearchPerson[];
  isSearching: boolean;
}) {
  const topResources = resources.slice(0, 4);
  const relatedCourses = courses.slice(0, 4);
  const visibleResources = activeTab === "top" ? topResources : resources;
  const showResources = activeTab === "top" || activeTab === "resources";
  const showCourses = activeTab === "top" || activeTab === "courses";
  const showPeople = activeTab === "people";
  const totalResults = resources.length + courses.length + people.length;

  return (
    <div className="space-y-6">
      {isSearching ? (
        <div className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-5 text-center">
          <p className="text-[13px] font-semibold text-[var(--student-text-muted)]">
            Searching your department resources...
          </p>
        </div>
      ) : null}

      {!isSearching && totalResults === 0 ? (
        <div className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-14 text-center">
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
  );
}

function SearchForm({
  query,
  onQueryChange,
  onSubmit,
  inputRef,
  placeholder,
  onClear,
  onFocus,
  compact = false,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  placeholder: string;
  onClear?: () => void;
  onFocus: () => void;
  compact?: boolean;
}) {
  return (
    <form
      onSubmit={onSubmit}
      className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-[12px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 transition-all duration-200 focus-within:border-[var(--student-border-strong)] focus-within:ring-2 focus-within:ring-[var(--student-accent-border)] ${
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
        onFocus={onFocus}
        onChange={(event) =>
          onQueryChange(clampRateLimitedInput(event.target.value, 80))
        }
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
            className="text-[12.5px] font-bold text-[var(--student-accent)] transition hover:text-[var(--student-accent)]"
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
      className="group flex items-center gap-3 border-b border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 py-3 transition last:border-b-0 hover:bg-[var(--student-surface-alt)]"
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
    <article className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 py-3.5 transition hover:border-[var(--student-border-strong)] hover:bg-[var(--student-surface-alt)]">
      <div className="group flex items-start gap-3">
        <ResourceIcon fileType={resource.fileType} />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Link href={resource.href}>
                <h3 className="line-clamp-2 text-[14.5px] font-bold leading-snug text-[var(--student-text)] group-hover:text-[var(--student-accent)]">
                  {resource.title}
                </h3>
              </Link>

              <ExpandableDescription
                text={resource.description}
                className="mt-1 text-[12.5px] leading-5 text-[var(--student-text-muted)]"
              />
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
      </div>
    </article>
  );
}

function CourseWideCard({ course }: { course: StudentSearchCourse }) {
  return (
    <Link
      href={course.href}
      className="flex items-center gap-3 rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 py-3 transition hover:border-[var(--student-border-strong)] hover:bg-[var(--student-surface-alt)]"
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
          {formatCount(course.resources, "resource")} ·{" "}
          {formatCount(course.active, "active")}
        </span>
      </span>
    </Link>
  );
}

function PersonRow({ person }: { person: StudentSearchPerson }) {
  return (
    <Link
      href={person.href}
      className="block rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 transition hover:border-[var(--student-border-strong)] hover:bg-[var(--student-surface-alt)]"
    >
      <article className="flex items-start gap-3">
        {person.imageUrl ? (
          <Image
            src={person.imageUrl}
            alt={`${person.name} profile image`}
            width={48}
            height={48}
            className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-[var(--student-accent)]/15"
            unoptimized
          />
        ) : (
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-[13px] font-extrabold text-white ring-2 ring-[var(--student-accent)]/15">
            {person.avatar}
          </span>
        )}

        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate text-[15px] font-bold text-[var(--student-text)]">
              {person.name}
            </span>
            {person.isVerified ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--student-accent-soft)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--student-accent)]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Verified
              </span>
            ) : null}
          </span>

          <span className="mt-1 block truncate text-[12px] font-medium text-[var(--student-text-muted)]">
            {person.handle}
          </span>

          <span className="mt-3 flex flex-wrap gap-2 text-[11.5px] font-semibold text-[var(--student-text-muted)]">
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--student-surface-alt)] px-2.5 py-1">
              <GraduationCap className="h-3.5 w-3.5 text-[var(--student-accent)]" />
              {person.department}
              {person.level ? ` • ${person.level}` : ""}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--student-surface-alt)] px-2.5 py-1">
              <School className="h-3.5 w-3.5 text-[var(--student-accent)]" />
              {person.university}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--student-surface-alt)] px-2.5 py-1">
              {person.meta}
            </span>
          </span>
        </span>
      </article>
    </Link>
  );
}


