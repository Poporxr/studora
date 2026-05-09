"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowUpFromLine,
  BarChart3,
  Bookmark,
  Check,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Eye,
  Repeat2,
  Search,
  X,
  Clock,
  Sparkles,
} from "lucide-react";

import { DefaultImage } from "../_components/default-image";
import { StudentNotificationsTrigger } from "../_components/student-notifications";
import { StudoraLogo } from "../_components/studora-logo";

type FeedTab = {
  id: "for-you" | "university";
  label: string;
  icon: LucideIcon;
};

export type StudentDashboardFeedItem = {
  author: string;
  authorHandle: string;
  authorProfileHref: string;
  badge: string;
  category: string;
  code: string;
  comments: string;
  description: string;
  departmentInitials: string;
  departmentTone: "blue" | "emerald" | "amber" | "rose" | "violet";
  fileSize: string;
  href: string;
  likes: string;
  meta: string;
  pages: string;
  previewHref: string;
  previewBody: string;
  previewTitle: string;
  reposts: string;
  time: string;
  title: string;
  views: string;
};

const feedTabs: FeedTab[] = [
  { id: "for-you", label: "For you", icon: Sparkles },
  { id: "university", label: "My University", icon: Clock },
];

const fallbackFeedItems: StudentDashboardFeedItem[] = [
  {
    author: "Computer Science Dept.",
    authorHandle: "@csc",
    authorProfileHref: "/student/user-profile/dept-csc",
    badge: "Lecture Note",
    category: "CSC 203",
    code: "Data Structures",
    comments: "15",
    departmentInitials: "CS",
    departmentTone: "violet",
    description:
      "Comprehensive notes covering arrays, linked lists, stacks, queues and more.",
    fileSize: "2.4 MB",
    href: "/student/post/csc203-data-structures",
    likes: "243",
    meta: "200L",
    pages: "85 pages",
    previewHref: "/student/courses/CSC203",
    previewBody:
      "The basic idea is to pick top of stack. It increases the time after a new item pushes, then decreases when pop removes items.",
    previewTitle: "3.2 Stack Implementation",
    reposts: "81",
    time: "2h ago",
    title: "Data Structures Lecture Notes.pdf",
    views: "12K",
  },
  {
    author: "Mathematics Dept.",
    authorHandle: "@mth",
    authorProfileHref: "/student/user-profile/dept-mth",
    badge: "Past Questions",
    category: "MTH 201",
    code: "Linear Algebra",
    comments: "23",
    departmentInitials: "MTH",
    departmentTone: "emerald",
    description: "All past exams with solutions from 2021 to 2024.",
    fileSize: "3.1 MB",
    href: "/student/post/mth201-linear-algebra",
    likes: "512",
    meta: "200L",
    pages: "120 pages",
    previewHref: "/student/courses/MTH201",
    previewBody:
      "Transform sin into cos, then solve the system of linear equations with the provided row-reduction steps.",
    previewTitle: "2021/2024 Mathematics",
    reposts: "203",
    time: "5h ago",
    title: "Past Questions 2021 – 2024.pdf",
    views: "24K",
  },
  {
    author: "Physics Dept.",
    authorHandle: "@phy",
    authorProfileHref: "/student/user-profile/dept-phy",
    badge: "Lecture Note",
    category: "PHY 101",
    code: "Mechanics",
    comments: "18",
    departmentInitials: "PHY",
    departmentTone: "amber",
    description:
      "Detailed explanation of types of forces, free body diagrams and applications.",
    fileSize: "1.8 MB",
    href: "/student/post/phy101-mechanics",
    likes: "328",
    meta: "100L",
    pages: "64 pages",
    previewHref: "/student/courses/PHY101",
    previewBody:
      "In mechanics, forces are pushes or pulls that can cause an object to accelerate, deform or change direction.",
    previewTitle: "5.3 Types of Forces",
    reposts: "96",
    time: "8h ago",
    title: "Mechanics Lecture 5: Forces.pdf",
    views: "18K",
  },
  {
    author: "Biochemistry Dept.",
    authorHandle: "@bch",
    authorProfileHref: "/student/user-profile/dept-bch",
    badge: "Lab Guide",
    category: "BCH 212",
    code: "Enzymology",
    comments: "9",
    departmentInitials: "BCH",
    departmentTone: "rose",
    description:
      "Practical guide for enzyme kinetics, lab safety notes and result tables.",
    fileSize: "960 KB",
    href: "/student/post/bch212-enzymology",
    likes: "147",
    meta: "200L",
    pages: "42 pages",
    previewHref: "/student/courses/BCH212",
    previewBody:
      "Record each reaction rate at fixed substrate concentration, then compare the plotted intercept across the sample groups.",
    previewTitle: "Enzyme Kinetics Practical",
    reposts: "44",
    time: "11h ago",
    title: "Enzyme Kinetics Lab Manual.pdf",
    views: "7K",
  },
];

const toneConfig: Record<
  StudentDashboardFeedItem["departmentTone"],
  { avatar: string; badge: string; ring: string }
> = {
  amber: {
    avatar: "bg-amber-500 text-white",
    badge: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
    ring: "ring-amber-200 dark:ring-amber-500/20",
  },
  blue: {
    avatar: "bg-blue-600 text-white",
    badge: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
    ring: "ring-blue-200 dark:ring-blue-500/20",
  },
  emerald: {
    avatar: "bg-emerald-600 text-white",
    badge: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    ring: "ring-emerald-200 dark:ring-emerald-500/20",
  },
  rose: {
    avatar: "bg-rose-500 text-white",
    badge: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
    ring: "ring-rose-200 dark:ring-rose-500/20",
  },
  violet: {
    avatar: "bg-violet-600 text-white",
    badge: "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300",
    ring: "ring-violet-200 dark:ring-violet-500/20",
  },
};

function FeedAction({
  icon: Icon,
  label,
  accent,
  href,
}: {
  icon: LucideIcon;
  label?: string;
  accent?: boolean;
  href?: string;
}) {
  const className = `group inline-flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] font-semibold transition-all duration-150 ${
    accent
      ? "text-indigo-500 hover:bg-indigo-50 hover:text-indigo-700 dark:text-indigo-400 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
      : "text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800/60 dark:hover:text-slate-300"
  }`;
  const content = (
    <>
      <Icon
        className="h-[15px] w-[15px] shrink-0 transition-transform duration-150 group-hover:scale-110"
        strokeWidth={2}
      />
      {label ? <span className="tabular-nums">{label}</span> : null}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={className} aria-label="Open post comments">
        {content}
      </Link>
    );
  }

  return (
    <button type="button" className={className}>
      {content}
    </button>
  );
}

function DeptAvatar({ item }: { item: StudentDashboardFeedItem }) {
  const tone = toneConfig[item.departmentTone];
  return (
    <Link
      href={item.authorProfileHref}
      aria-label={`Open ${item.author} profile`}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[12px] font-black ring-2 ring-offset-2 ring-offset-white transition-transform duration-150 hover:scale-105 dark:ring-offset-slate-950 sm:h-11 sm:w-11 sm:rounded-[14px] md:h-9 md:w-9 md:text-[11px] ${tone.avatar} ${tone.ring}`}
    >
      {item.departmentInitials}
    </Link>
  );
}

function PdfPreview({ item }: { item: StudentDashboardFeedItem }) {
  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-slate-100 bg-slate-50/80 dark:border-slate-800/80 dark:bg-slate-900/50">
      <div className="flex items-stretch">
        {/* PDF icon column */}
        <div className="flex w-14 shrink-0 flex-col items-center justify-center border-r border-slate-100 bg-white py-4 dark:border-slate-800 dark:bg-slate-900/80">
          <span className="relative flex h-9 w-7 flex-col items-center justify-center rounded-[6px] bg-red-500 text-[9px] font-black leading-none text-white shadow-sm">
            <span className="absolute -right-0 top-0 h-2.5 w-2.5 rounded-bl-[4px] rounded-tr-[6px] bg-red-300" />
            PDF
          </span>
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1 px-4 py-3">
          <p className="truncate text-[12px] font-bold text-slate-800 dark:text-slate-100">
            {item.previewTitle}
          </p>
          <p className="mt-1 line-clamp-2 text-[11px] leading-[1.6] text-slate-500 dark:text-slate-400">
            {item.previewBody}
          </p>
        </div>

        {/* Meta column */}
        <div className="flex shrink-0 flex-col items-end justify-center gap-1 border-l border-slate-100 px-4 py-3 text-[11px] font-medium text-slate-400 dark:border-slate-800 dark:text-slate-500">
          <span>{item.fileSize}</span>
          <span>{item.pages}</span>
        </div>
      </div>
    </div>
  );
}

function BadgePill({
  label,
  tone,
}: {
  label: string;
  tone: StudentDashboardFeedItem["departmentTone"];
}) {
  const t = toneConfig[tone];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-bold tracking-wide uppercase ${t.badge}`}
    >
      {label}
    </span>
  );
}

function FeedCard({ item }: { item: StudentDashboardFeedItem }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <article className="group relative border-b border-slate-100 px-4 py-4 transition-colors hover:bg-slate-50/60 sm:px-6 dark:border-slate-800/60 dark:hover:bg-slate-900/40 md:px-0 md:py-4">
      <div className="flex gap-3 md:gap-4">
        <div className="flex flex-col items-center gap-2 pt-0.5">
          <DeptAvatar item={item} />
        </div>

        <div className="min-w-0 flex-1 pb-0.5">
          {/* Header row */}
          <div className="flex min-w-0 items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
                <Link
                  href={item.authorProfileHref}
                  className="truncate text-[13.5px] font-extrabold text-slate-900 transition hover:text-indigo-600 sm:text-[14px] md:text-[13px] dark:text-white dark:hover:text-indigo-300"
                >
                  {item.author}
                </Link>
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                </span>
                <span className="text-[12px] text-slate-400 dark:text-slate-500">
                  {item.authorHandle}
                </span>
                <span className="text-slate-300 dark:text-slate-600">·</span>
                <span className="text-[12px] text-slate-400 dark:text-slate-500">
                  {item.time}
                </span>
              </div>

              {/* Course tags */}
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {[item.category, item.meta].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="relative shrink-0" ref={menuRef}>
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label="More options"
                onClick={() => setMenuOpen((current) => !current)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 opacity-100 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-white md:opacity-0 md:group-hover:opacity-100"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
              {menuOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 top-8 z-40 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_18px_48px_rgba(15,23,42,0.16)] dark:border-slate-800 dark:bg-slate-950"
                >
                  <Link
                    href={item.previewHref}
                    role="menuitem"
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
                    onClick={() => setMenuOpen(false)}
                  >
                    <Eye className="h-3.5 w-3.5" strokeWidth={2.2} />
                    Preview resource
                  </Link>
                </div>
              ) : null}
            </div>
          </div>

          {/* Content */}
          <Link href={item.href} className="mt-2.5 block">
            <h2 className="text-[15px] font-extrabold leading-snug tracking-tight text-slate-900 sm:text-[17px] md:text-[14px] dark:text-white">
              {item.title}
            </h2>
            <p className="mt-1.5 text-[13px] leading-[1.65] text-slate-500 md:text-[12px] md:leading-[1.6] dark:text-slate-400">
              {item.description}
            </p>
            <PdfPreview item={item} />
          </Link>

          {/* Badge */}
          <div className="mt-3">
            <BadgePill label={item.badge} tone={item.departmentTone} />
          </div>

          {/* Actions */}
          <div className="mt-2 flex items-center gap-0.5">
            <FeedAction icon={MessageCircle} label={item.comments} href={item.href} />
            <FeedAction icon={Repeat2} label={item.reposts} />
            <FeedAction icon={Heart} label={item.likes} />
            <FeedAction icon={BarChart3} label={item.views} />
            <span className="flex-1" />
            <FeedAction icon={Bookmark} accent />
            <FeedAction icon={ArrowUpFromLine} accent />
          </div>
        </div>
      </div>
    </article>
  );
}

export function StudentDashboardFeedClient({
  feedItems,
  universityFeedItems,
}: {
  feedItems: StudentDashboardFeedItem[];
  universityFeedItems: StudentDashboardFeedItem[];
}) {
  const [activeFeedTab, setActiveFeedTab] = useState<FeedTab["id"]>("for-you");
  const activeFeedItems =
    activeFeedTab === "for-you" ? feedItems : universityFeedItems;
  const resolvedFeedItems =
    activeFeedItems.length > 0 ? activeFeedItems : fallbackFeedItems;
  const feedRef = useRef<HTMLDivElement>(null);
  const accumulatedDeltaRef = useRef(0);
  const chromeHiddenRef = useRef(false);
  const lastScrollTopRef = useRef(0);
  const [chromeHidden, setChromeHidden] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const feedElement = feedRef.current;
    let scrollElement: HTMLElement | Window = window;

    if (feedElement) {
      const shellMain = feedElement.closest("main");
      if (shellMain) scrollElement = shellMain as HTMLElement;
    }

    const getScrollTop = () =>
      scrollElement === window
        ? window.scrollY
        : (scrollElement as HTMLElement).scrollTop;

    const syncMobileNav = (hidden: boolean) => {
      if (chromeHiddenRef.current === hidden) return;
      chromeHiddenRef.current = hidden;
      setChromeHidden(hidden);
      window.dispatchEvent(
        new CustomEvent("student-mobile-nav-visibility", { detail: { hidden } }),
      );
    };

    const handleScroll = () => {
      const currentScrollTop = getScrollTop();
      const delta = currentScrollTop - lastScrollTopRef.current;

      if (currentScrollTop < 24) {
        accumulatedDeltaRef.current = 0;
        syncMobileNav(false);
      } else if (Math.abs(delta) > 0) {
        const directionChanged =
          (delta > 0 && accumulatedDeltaRef.current < 0) ||
          (delta < 0 && accumulatedDeltaRef.current > 0);
        accumulatedDeltaRef.current = directionChanged
          ? delta
          : accumulatedDeltaRef.current + delta;

        if (accumulatedDeltaRef.current > 28) {
          syncMobileNav(true);
          accumulatedDeltaRef.current = 0;
        } else if (accumulatedDeltaRef.current < -28) {
          syncMobileNav(false);
          accumulatedDeltaRef.current = 0;
        }
      }
      lastScrollTopRef.current = Math.max(currentScrollTop, 0);
    };

    lastScrollTopRef.current = getScrollTop();
    scrollElement.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      scrollElement.removeEventListener("scroll", handleScroll);
      syncMobileNav(false);
    };
  }, []);

  return (
    <div
      ref={feedRef}
      className="min-h-[calc(100dvh-7rem)] bg-white md:min-h-dvh dark:bg-slate-950"
    >
      {/* ─── HEADER ─── */}
      <header
        className={`fixed inset-x-0 top-0 z-40 border-b border-slate-100/80 bg-white/90 backdrop-blur-xl transition-transform duration-300 ease-out will-change-transform dark:border-slate-800/70 dark:bg-slate-950/90 md:sticky md:inset-auto md:translate-y-0 ${
          chromeHidden ? "-translate-y-full" : "translate-y-0"
        }`}
      >
        {/* ── Mobile top bar ── */}
        <div className="flex h-12 items-center justify-between gap-3 px-4 md:hidden">
          <Link href="/student/profile" className="relative shrink-0">
            <DefaultImage
              alt="Student profile image"
              variant="avatar"
              initials="SA"
              tone="violet"
              className="h-9 w-9 rounded-full ring-2 ring-indigo-200 ring-offset-1 dark:ring-indigo-500/30"
            />
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-indigo-500 dark:border-slate-950" />
          </Link>

          <Link href="/student/home" className="text-slate-950 dark:text-white">
            <StudoraLogo compact className="h-8 w-auto" />
          </Link>

          <StudentNotificationsTrigger
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none dark:text-slate-300 dark:hover:bg-slate-800"
            iconClassName="h-5 w-5"
            dotClassName="absolute right-1.5 top-1.5 h-2 w-2 rounded-full border-2 border-white bg-indigo-500 dark:border-slate-950"
          />
        </div>

        {/* ── Desktop header bar ── */}
        <div className="relative hidden h-14 items-center border-b border-slate-100/80 px-6 dark:border-slate-800/70 md:flex lg:px-10 lg:h-16 ">
          {/* Spacer */}
          <div className="flex-1" />

          {/* Tab nav — centered */}
          <nav
            className="absolute inset-x-0 mx-auto grid h-14 w-[420px] max-w-[48vw] grid-cols-2"
            aria-label="Feed filters"
          >
            {feedTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeFeedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFeedTab(tab.id)}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex items-center justify-center gap-1.5 px-4 text-[12.5px] font-bold transition-colors duration-150 ${
                    active
                      ? "text-indigo-600 dark:text-indigo-400"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={2.5} />
                  {tab.label}
                  {active && (
                    <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-t-full bg-indigo-600 dark:bg-indigo-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right controls */}
          <div className="flex flex-1 items-center justify-end gap-2">
            {searchOpen ? (
              <div className="absolute inset-x-4 inset-y-2 z-30 flex items-center gap-3 rounded-xl border border-indigo-200 bg-white px-4 shadow-lg dark:border-indigo-500/25 dark:bg-slate-950">
                <Search
                  className="h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-400"
                  strokeWidth={2.5}
                />
                <input
                  autoFocus
                  type="search"
                  placeholder="Search resources, departments, notes…"
                  className="min-w-0 flex-1 bg-transparent text-[13px] font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <X className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search resources"
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <Search className="h-4 w-4" strokeWidth={2.5} />
              </button>
            )}
            <StudentNotificationsTrigger
              className="relative flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              iconClassName="h-4 w-4"
              dotClassName="absolute right-1.5 top-1.5 h-2 w-2 rounded-full border-2 border-white bg-indigo-500 dark:border-slate-950"
            />
          </div>
        </div>

        {/* ── Mobile tab nav ── */}
        <nav
          className="grid h-10 grid-cols-2 items-stretch px-2 md:hidden"
          aria-label="Feed filters"
        >
          {feedTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeFeedTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFeedTab(tab.id)}
                aria-current={active ? "page" : undefined}
                className={`relative flex items-center justify-center gap-1.5 text-[12.5px] font-bold transition-colors ${
                  active
                    ? "text-indigo-600 dark:text-indigo-400"
                    : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={2.5} />
                {tab.label}
                {active && (
                  <span className="absolute inset-x-4 bottom-0 h-[2px] rounded-t-full bg-indigo-600 dark:bg-indigo-400" />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* ─── FEED ─── */}
      <main className="pt-[88px] md:pt-0">
        <div className="md:mx-auto md:max-w-[680px] lg:max-w-[780px]">
          {resolvedFeedItems.map((item) => (
            <FeedCard key={item.title} item={item} />
          ))}
        </div>
      </main>

      {/* ─── FAB ─── */}
      <Link
        href="/student/home/upload"
        aria-label="Create or upload resource"
        className="fixed bottom-[5.5rem] right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-[0_12px_32px_rgba(79,70,229,0.35)] transition-all duration-200 hover:scale-105 hover:bg-indigo-500 active:scale-95 md:hidden"
      >
        <Plus className="h-7 w-7" strokeWidth={2.5} />
      </Link>
    </div>
  );
}
