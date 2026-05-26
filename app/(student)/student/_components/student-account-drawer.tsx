"use client";

import { useClerk } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  Bookmark,
  CircleHelp,
  Check,
  Download,
  LogOut,
  Paperclip,
  Settings,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Spinner } from "@/components/ui/spinner";
import type { StudentSession } from "../../student-shell-client";
import { DefaultImage } from "./default-image";
import { useStudentNotifications } from "./student-notifications";

type StudentAccountDrawerContextValue = {
  open: () => void;
  user: StudentSession;
};

const StudentAccountDrawerContext =
  createContext<StudentAccountDrawerContextValue | null>(null);

type AccountLinkItem = {
  href: string;
  icon: LucideIcon;
  label: string;
  match: string[];
};

const primaryAccountItems: AccountLinkItem[] = [
  {
    href: "/student/profile",
    icon: UserRound,
    label: "Profile",
    match: ["/student/profile", "/student/user-profile"],
  },
  {
    href: "/student/home",
    icon: BarChart3,
    label: "Home feed",
    match: ["/student/home"],
  },
  {
    href: "/student/settings/downloads",
    icon: Download,
    label: "Downloads",
    match: ["/student/settings/downloads"],
  },
  {
    href: "/student/bookmarks",
    icon: Bookmark,
    label: "Bookmarks",
    match: ["/student/bookmarks"],
  },
  {
    href: "/student/settings/saved",
    icon: Paperclip,
    label: "Clipped",
    match: ["/student/settings/saved"],
  },
];

const secondaryAccountItems: AccountLinkItem[] = [
  {
    href: "/student/settings/statistics",
    icon: BarChart3,
    label: "Activity",
    match: ["/student/settings/statistics"],
  },
  {
    href: "/student/settings",
    icon: Settings,
    label: "Settings",
    match: ["/student/settings"],
  },
  {
    href: "/contact",
    icon: CircleHelp,
    label: "Help",
    match: ["/contact"],
  },
];

function getInitials(name: string) {
  return (
    name
      .split(/[\s._-]+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "ST"
  );
}

function isActive(pathname: string, item: AccountLinkItem) {
  return item.match.some(
    (match) => pathname === match || pathname.startsWith(`${match}/`),
  );
}

function AccountDrawerLink({
  item,
  onClick,
  pathname,
}: {
  item: AccountLinkItem;
  onClick: () => void;
  pathname: string;
}) {
  const active = isActive(pathname, item);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`group flex min-h-11 items-center gap-3 rounded-[8px] px-2 text-[15px] font-black transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)] dark:focus-visible:ring-white/35 ${
        active
          ? "bg-slate-100 text-slate-950 dark:bg-white/10 dark:text-white"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-zinc-300 dark:hover:bg-white/7 dark:hover:text-white"
      }`}
    >
      <Icon
        className={`h-[23px] w-[23px] shrink-0 ${
          active
            ? "text-slate-950 dark:text-white"
            : "text-slate-500 group-hover:text-slate-950 dark:text-zinc-400 dark:group-hover:text-white"
        }`}
        strokeWidth={3}
      />
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
    </Link>
  );
}

function AccountDrawerContent({
  onClose,
  open,
  user,
}: {
  onClose: () => void;
  open: boolean;
  user: StudentSession;
}) {
  const { signOut } = useClerk();
  const { showToast } = useToast();
  const { open: openNotifications, unreadCount } = useStudentNotifications();
  const pathname = usePathname();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const initials = useMemo(() => getInitials(user.name), [user.name]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose, open]);

  const handleNotifications = () => {
    onClose();
    openNotifications();
  };

  const handleSignOut = async () => {
    if (isSigningOut) return;

    setIsSigningOut(true);

    try {
      await signOut({ redirectUrl: "/" });
    } catch {
      setIsSigningOut(false);
      showToast({
        title: "Could not sign out",
        description: "Please check your connection and try again.",
        variant: "error",
      });
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[80] ${open ? "" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      <button
        type="button"
        aria-label="Close account menu"
        onClick={onClose}
        className={`absolute inset-0 bg-black/45 transition-opacity duration-200 dark:bg-black/75 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      <aside
        id="student-account-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Student account menu"
        className={`absolute inset-y-0 left-0 flex w-[min(78vw,262px)] flex-col border-r border-slate-200 bg-white text-slate-950 shadow-[0_24px_80px_rgba(15,23,42,0.18)] transition-transform duration-300 ease-out dark:border-white/10 dark:bg-[#050505] dark:text-white dark:shadow-[0_24px_80px_rgba(0,0,0,0.55)] ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="border-b border-slate-200 px-4 pb-4 pt-[calc(env(safe-area-inset-top,0px)+1rem)] dark:border-white/10">
          <div className="flex min-w-0 items-center gap-3">
            {user.imageUrl ? (
              <Image
                src={user.imageUrl}
                alt="Student profile image"
                width={44}
                height={44}
                className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-slate-200 dark:ring-white/20"
                unoptimized
              />
            ) : (
              <DefaultImage
                alt="Student profile image"
                variant="avatar"
                initials={initials}
                tone="violet"
                className="h-11 w-11 shrink-0 rounded-full ring-2 ring-slate-200 dark:ring-white/20"
              />
            )}

            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-1.5">
                <p className="truncate text-[15px] font-black text-slate-950 dark:text-white">
                  {user.name}
                </p>
                {user.verified ? (
                  <span
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white"
                    title="Verified student"
                  >
                    <Check className="h-2.5 w-2.5" strokeWidth={3.2} />
                  </span>
                ) : null}
              </div>
              <p className="truncate text-[12px] font-semibold text-slate-500 dark:text-zinc-400">
                {user.username}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-1.5 text-[12px] font-bold">
            <p className="min-w-0 truncate text-slate-700 dark:text-zinc-300">
              <span className="text-slate-400 dark:text-zinc-500">University</span>
              <span className="px-1.5 text-slate-300 dark:text-zinc-600">/</span>
              {user.university}
            </p>
            <p className="min-w-0 truncate text-slate-700 dark:text-zinc-300">
              <span className="text-slate-400 dark:text-zinc-500">Department</span>
              <span className="px-1.5 text-slate-300 dark:text-zinc-600">/</span>
              {user.department}
            </p>
            <p className="min-w-0 truncate text-slate-700 dark:text-zinc-300">
              <span className="text-slate-400 dark:text-zinc-500">Level</span>
              <span className="px-1.5 text-slate-300 dark:text-zinc-600">/</span>
              {user.level}
            </p>
            <p className="min-w-0 truncate text-slate-700 dark:text-zinc-300">
              <span className="text-slate-400 dark:text-zinc-500">Uploads</span>
              <span className="px-1.5 text-slate-300 dark:text-zinc-600">/</span>
              {user.totalUploads.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="no-scrollbar flex-1 overflow-y-auto px-3 py-3">
          <nav aria-label="Account navigation" className="space-y-1.5">
            {primaryAccountItems.map((item) => (
              <AccountDrawerLink
                key={item.href}
                item={item}
                onClick={onClose}
                pathname={pathname}
              />
            ))}

            <button
              type="button"
              onClick={handleNotifications}
              className="group flex min-h-11 w-full items-center gap-3 rounded-[8px] px-2 text-left text-[15px] font-black text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)] dark:text-zinc-300 dark:hover:bg-white/7 dark:hover:text-white dark:focus-visible:ring-white/35"
            >
              <Bell className="h-[23px] w-[23px] shrink-0 text-slate-500 group-hover:text-slate-950 dark:text-zinc-400 dark:group-hover:text-white" strokeWidth={3} />
              <span className="min-w-0 flex-1 truncate">Notifications</span>
              {unreadCount > 0 ? (
                <span className="rounded-full bg-slate-950 px-2 py-0.5 text-[11px] font-black text-white dark:bg-white dark:text-black">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              ) : null}
            </button>
          </nav>

          <nav
            aria-label="More account links"
            className="mt-3 border-t border-slate-200 pt-3 dark:border-white/10"
          >
            <div className="space-y-1.5">
              {secondaryAccountItems.map((item) => (
                <AccountDrawerLink
                  key={item.href}
                  item={item}
                  onClick={onClose}
                  pathname={pathname}
                />
              ))}
            </div>
          </nav>
        </div>

        <div className="border-t border-slate-200 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.85rem)] pt-3 dark:border-white/10">
          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            aria-busy={isSigningOut}
            className="group flex min-h-11 w-full items-center gap-3 rounded-[8px] px-2 text-left text-[15px] font-black text-red-400 transition hover:bg-red-500/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200 disabled:cursor-not-allowed disabled:opacity-75"
          >
            {isSigningOut ? (
              <Spinner className="h-[23px] w-[23px] shrink-0 text-red-400" />
            ) : (
              <LogOut className="h-[23px] w-[23px] shrink-0 text-red-400" strokeWidth={3} />
            )}
            <span className="min-w-0 flex-1 truncate">
              {isSigningOut ? "Signing out..." : "Log out"}
            </span>
          </button>
        </div>
      </aside>
    </div>
  );
}

export function StudentAccountDrawerProvider({
  children,
  user,
}: {
  children: ReactNode;
  user: StudentSession;
}) {
  const [open, setOpen] = useState(false);
  const value = useMemo(
    () => ({
      open: () => setOpen(true),
      user,
    }),
    [user],
  );

  return (
    <StudentAccountDrawerContext.Provider value={value}>
      {children}
      <AccountDrawerContent
        open={open}
        onClose={() => setOpen(false)}
        user={user}
      />
    </StudentAccountDrawerContext.Provider>
  );
}

export function useStudentAccountDrawer() {
  const context = useContext(StudentAccountDrawerContext);

  if (!context) {
    return {
      open: () => {},
      user: null,
    };
  }

  return context;
}

export function StudentAccountMenuTrigger({
  className,
  imageClassName = "h-10 w-10 rounded-full object-cover",
  fallbackClassName = "h-10 w-10 rounded-full",
}: {
  className?: string;
  imageClassName?: string;
  fallbackClassName?: string;
}) {
  const { open, user } = useStudentAccountDrawer();

  if (!user) return null;

  return (
    <button
      type="button"
      onClick={open}
      aria-label="Open account menu"
      aria-haspopup="dialog"
      aria-controls="student-account-drawer"
      className={className}
    >
      {user.imageUrl ? (
        <Image
          src={user.imageUrl}
          alt="Student profile image"
          width={44}
          height={44}
          className={imageClassName}
          unoptimized
        />
      ) : (
        <DefaultImage
          alt="Student profile image"
          variant="avatar"
          initials={getInitials(user.name)}
          tone="violet"
          className={fallbackClassName}
        />
      )}
    </button>
  );
}
