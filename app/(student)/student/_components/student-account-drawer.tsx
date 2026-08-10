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
import { ThemeIconToggle } from "./theme-toggle";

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
    href: "/student/downloads",
    icon: Download,
    label: "Downloads",
    match: ["/student/downloads"],
  },
  {
    href: "/student/bookmarks",
    icon: Bookmark,
    label: "Bookmarks",
    match: ["/student/bookmarks"],
  },
  {
    href: "/student/clipped",
    icon: Paperclip,
    label: "Clipped",
    match: ["/student/clipped"],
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
      className={`group flex min-h-[40px] items-center gap-3 rounded-[10px] px-3 text-[13.5px] font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:focus-visible:ring-white/20 ${
        active
          ? "bg-transparent font-black text-slate-950 dark:text-white"
          : "text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
      }`}
    >
      <Icon
        className={`h-[17px] w-[17px] shrink-0 transition-all duration-150 ${
          active
            ? "fill-current text-slate-950 dark:text-white"
            : "fill-none text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-300"
        }`}
        strokeWidth={active ? 2.8 : 2.2}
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
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close account menu"
        onClick={onClose}
        className={`absolute inset-0 bg-black/25 backdrop-blur-[2px] transition-opacity duration-200 dark:bg-black/60 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Drawer panel */}
      <aside
        id="student-account-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Student account menu"
        className={`absolute inset-y-0 left-0 flex w-[min(80vw,268px)] flex-col border-r border-slate-200/80 bg-[#f5f5f5] text-slate-950 shadow-[2px_0_32px_rgba(15,23,42,0.10)] transition-transform duration-300 ease-out dark:border-white/[0.06] dark:bg-[#0d0d0d] dark:text-white dark:shadow-[2px_0_32px_rgba(0,0,0,0.5)] ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* User card */}
        <div className="border-b border-slate-200/80 px-4 pb-4 pt-[calc(env(safe-area-inset-top,0px)+1rem)] dark:border-white/[0.06]">
          <div className="flex items-center gap-3">
            {user.imageUrl ? (
              <Image
                src={user.imageUrl}
                alt="Student profile image"
                width={44}
                height={44}
                className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-slate-200 dark:ring-white/10"
                unoptimized
              />
            ) : (
              <DefaultImage
                alt="Student profile image"
                variant="avatar"
                initials={initials}
                tone="violet"
                className="h-11 w-11 shrink-0 rounded-full ring-2 ring-slate-200 dark:ring-white/10"
              />
            )}

            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-1.5">
                <p className="truncate text-[14.5px] font-black text-slate-950 dark:text-white">
                  {user.name}
                </p>
                {user.verified ? (
                  <span
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                    title="Verified student"
                  >
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                ) : null}
              </div>
              <p className="truncate text-[12px] font-semibold text-slate-400 dark:text-slate-500">
                {user.username}
              </p>
            </div>
          </div>

          {/* Meta info */}
          <div className="mt-4 space-y-1 rounded-[12px] bg-white px-3 py-3 shadow-[0_1px_4px_rgba(15,23,42,0.06)] dark:bg-white/[0.04] dark:shadow-none">
            {[
              { label: "Subscribers", value: user.subscriberCount.toLocaleString() },
              { label: "Subscriptions", value: user.subscriptionCount.toLocaleString() },
            ].map(({ label, value }) => (
              <div key={label} className="flex min-w-0 items-center gap-2">
                <span className="w-[92px] shrink-0 text-[11px] font-bold uppercase tracking-[0.06em] text-slate-400 dark:text-slate-600">
                  {label}
                </span>
                <span className="min-w-0 truncate text-[12px] font-semibold text-slate-700 dark:text-slate-300">
                  {value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Nav */}
        <div className="no-scrollbar flex-1 overflow-y-auto px-3 py-3">
          <nav aria-label="Account navigation" className="space-y-0.5">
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
              className="group flex min-h-[40px] w-full items-center gap-3 rounded-[10px] px-3 text-left text-[13.5px] font-bold text-slate-500 transition-all duration-150 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-slate-200 dark:focus-visible:ring-white/20"
            >
              <Bell
                className="h-[17px] w-[17px] shrink-0 fill-none text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-300"
                strokeWidth={2.2}
              />
              <span className="min-w-0 flex-1 truncate">Notifications</span>
              {unreadCount > 0 ? (
                <span className="rounded-full bg-slate-950 px-1.5 py-0.5 text-[10px] font-black text-white dark:bg-white dark:text-slate-950">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              ) : null}
            </button>
          </nav>

          <nav
            aria-label="Activity links"
            className="mt-3 border-t border-slate-200/80 pt-3 dark:border-white/[0.06]"
          >
            <p className="px-3 pb-1.5 text-[10.5px] font-black uppercase tracking-[0.12em] text-slate-400 dark:text-slate-600">
              Activity
            </p>
            <div className="space-y-0.5">
              {secondaryAccountItems.slice(0, 1).map((item) => (
                <AccountDrawerLink
                  key={item.href}
                  item={item}
                  onClick={onClose}
                  pathname={pathname}
                />
              ))}
            </div>
          </nav>

          <nav
            aria-label="Settings links"
            className="mt-3 border-t border-slate-200/80 pt-3 dark:border-white/[0.06]"
          >
            <p className="px-3 pb-1.5 text-[10.5px] font-black uppercase tracking-[0.12em] text-slate-400 dark:text-slate-600">
              Settings
            </p>
            <div className="space-y-0.5">
              {secondaryAccountItems.slice(1).map((item) => (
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

        {/* Sign out */}
        <div className="shrink-0 border-t border-slate-200/80 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-2.5 dark:border-white/[0.06]">
          <div className="mb-2.5 flex items-center justify-between gap-3 rounded-[12px] bg-white px-3 py-2.5 shadow-[0_1px_4px_rgba(15,23,42,0.06)] dark:bg-white/[0.04] dark:shadow-none">
            <span className="text-[12.5px] font-bold text-slate-500 dark:text-slate-400">
              Appearance
            </span>
            <ThemeIconToggle className="shrink-0 border-0 bg-slate-100 shadow-none dark:bg-white/[0.05]" />
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            aria-busy={isSigningOut}
            className="group flex min-h-[40px] w-full items-center gap-3 rounded-[10px] px-3 text-left text-[13.5px] font-bold text-red-400 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-red-500/10"
          >
            {isSigningOut ? (
              <Spinner className="h-[17px] w-[17px] shrink-0 text-red-400" />
            ) : (
              <LogOut
                className="h-[17px] w-[17px] shrink-0 fill-none text-red-400"
                strokeWidth={2.2}
              />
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
    () => ({ open: () => setOpen(true), user }),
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
    return { open: () => {}, user: null };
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
