"use client";

import { useClerk } from "@clerk/nextjs";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Bell, Bookmark, CircleHelp, Check, Download, LogOut, Paperclip, Settings, UserRound, LogIn, UserPlus, X, LockKeyhole, Cookie, type LucideIcon } from "lucide-react";
import { createContext, type ReactNode, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Dialog } from "radix-ui";

import { useToast } from "@/components/providers/toast-provider";
import { Spinner, LinkSpinner } from "@/components/ui/spinner";
import type { StudentSession } from "../../student-shell-client";
import { StudentAvatar } from "./student-avatar";

import { useStudentNotifications } from "./student-notifications";
import { ThemeIconToggle } from "./theme-toggle";

type StudentAccountDrawerContextValue = {
  open: () => void;
  user: StudentSession | null;
  guest?: boolean;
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
    label: "Starred",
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
    href: "/student/settings/subscription",
    icon: Check,
    label: "Plans & upgrades",
    match: ["/student/settings/subscription"],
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
      inert={!open}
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
            <StudentAvatar name={user.name} initials={initials} imageUrl={user.imageUrl} size={44} subscriptionBadge={user.subscriptionBadge} />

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

          <div className="mt-4 grid grid-cols-2 divide-x divide-slate-200 dark:divide-white/10">
            <Link onClick={onClose} href="/student/profile/connections?tab=following" className="min-h-11 rounded-sm focus-visible:outline-2">
              <span className="block text-base font-bold">{user.subscriptionCount.toLocaleString()}</span>
              <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">Following</span>
            </Link>
            <Link onClick={onClose} href="/student/profile/connections?tab=followers" className="min-h-11 rounded-sm pl-3 focus-visible:outline-2">
              <span className="block text-base font-bold">{user.subscriberCount.toLocaleString()}</span>
              <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">Followers</span>
            </Link>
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
            aria-label="Settings links"
            className="mt-3 border-t border-slate-200/80 pt-3 dark:border-white/[0.06]"
          >
            <p className="px-3 pb-1.5 text-[10.5px] font-black uppercase tracking-[0.12em] text-slate-400 dark:text-slate-600">
              Settings
            </p>
            <div className="space-y-0.5">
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
  guest = false,
}: {
  children: ReactNode;
  user?: StudentSession;
  guest?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [authTarget, setAuthTarget] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const guestContentRef = useRef<HTMLDivElement>(null);
  const accountTriggerRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const promptedPathRef = useRef<string | null>(null);
  const pathname = usePathname();
  const value = useMemo(
    () => ({ open: () => setOpen(true), user: user ?? null, guest }),
    [user, guest],
  );

  useEffect(() => {
    if (!guest) return;
    function showAuthentication(event: Event) {
      const href = (event as CustomEvent<string>).detail;
      const url = new URL(href || "/login", window.location.origin);
      const target = url.pathname.startsWith("/student/") ? `${url.pathname}${url.search}` : url.searchParams.get("redirect_url");
      lastTriggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      promptedPathRef.current = pathname;
      setOpen(false);
      setLimitReached(false);
      setAuthTarget(target?.startsWith("/student/") ? target : "");
    }
    window.addEventListener("studora-guest-auth", showAuthentication);
    return () => window.removeEventListener("studora-guest-auth", showAuthentication);
  }, [guest, pathname]);

  useEffect(() => {
    if (!guest || open || authTarget !== null) return;
    const end = guestContentRef.current?.querySelector("[data-guest-feed-end]");
    if (!end) return;
    let frame = 0;
    const showEndPrompt = () => {
      const bounds = end.getBoundingClientRect();
      if (bounds.width === 0 || bounds.top > window.innerHeight - 64 || bounds.bottom < 0 || document.querySelector('[role="dialog"]') || promptedPathRef.current === pathname) return;
      promptedPathRef.current = pathname;
      lastTriggerRef.current = accountTriggerRef.current;
      setLimitReached(true);
      setAuthTarget("");
    };
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) showEndPrompt();
    }, { threshold: 0.5 });
    observer.observe(end);
    const afterCookies = () => { frame = requestAnimationFrame(showEndPrompt); };
    window.addEventListener("studora-cookie-saved", afterCookies);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("studora-cookie-saved", afterCookies);
    };
  }, [guest, pathname, open, authTarget]);

  if (guest) {
    return <StudentAccountDrawerContext.Provider value={value}>
      <div ref={guestContentRef} onClickCapture={(event) => {
        const link = (event.target as HTMLElement).closest<HTMLAnchorElement>("a[href]");
        if (!link || link.hasAttribute("data-auth-continue")) return;
        const url = new URL(link.href, window.location.origin);
        if (url.origin !== window.location.origin || !(url.pathname.startsWith("/student/") || url.pathname === "/login" || url.pathname === "/signup")) return;
        event.preventDefault();
        event.stopPropagation();
        requestGuestAuthentication(`${url.pathname}${url.search}`);
      }}>
        <header className="sticky top-0 z-30 grid h-16 grid-cols-[44px_1fr_44px] items-center border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur dark:border-white/10 dark:bg-[#0d0d0d]/95">
          <button ref={accountTriggerRef} type="button" onClick={() => setOpen(true)} aria-label="Open guest account menu" aria-haspopup="dialog" className="flex h-11 w-11 items-center justify-center rounded-full">
            <StudentAvatar name="Guest" initials="" guest size={44} />
          </button>
          <Link href="/" aria-label="Studora home" className="justify-self-center text-[24px] font-black tracking-[-0.05em] text-[#1d9bf0]">STUDORA</Link>
          <span aria-hidden="true" />
        </header>
        <div className="flex items-center justify-center gap-2 border-b border-slate-200/70 bg-sky-50/70 px-4 py-2.5 text-xs text-slate-500 dark:border-white/5 dark:bg-sky-400/5 dark:text-slate-400">
          <span className="shrink-0 rounded-full bg-sky-100 px-2 py-0.5 font-bold text-sky-700 dark:bg-sky-400/10 dark:text-sky-300">Guest preview</span>
          <span>A glimpse of Studora. Sign in for your full feed.</span>
        </div>
        {children}
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-[85] bg-black/40 backdrop-blur-[2px]" />
            <Dialog.Content onCloseAutoFocus={(event) => { event.preventDefault(); accountTriggerRef.current?.focus(); }} className="fixed inset-y-0 left-0 z-[86] flex w-[min(80vw,268px)] flex-col bg-[#f5f5f5] p-4 text-slate-950 shadow-xl outline-none dark:bg-[#0d0d0d] dark:text-white">
              <div className="flex items-center justify-between pt-[env(safe-area-inset-top,0px)]">
                <StudentAvatar name="Guest" initials="" guest size={42} />
                <Dialog.Close aria-label="Close account menu" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/5"><X size={20} /></Dialog.Close>
              </div>
              <Dialog.Title className="mt-3 text-base font-bold">Browsing as a guest</Dialog.Title>
              <Dialog.Description className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">Join your university community to save resources, ask Sage and take part.</Dialog.Description>
              <nav aria-label="Guest account" className="mt-5 space-y-1 border-t border-slate-200 pt-3 dark:border-white/10">
                <AccountDrawerLink item={{ href: "/login", icon: LogIn, label: "Sign in", match: [] }} pathname={pathname} onClick={() => setOpen(false)} />
                <AccountDrawerLink item={{ href: "/signup", icon: UserPlus, label: "Create account", match: [] }} pathname={pathname} onClick={() => setOpen(false)} />
                <AccountDrawerLink item={{ href: "/about", icon: CircleHelp, label: "About Studora", match: [] }} pathname={pathname} onClick={() => setOpen(false)} />
                <button type="button" onClick={() => { setOpen(false); window.dispatchEvent(new Event("studora-cookie-settings")); }} className="flex min-h-10 w-full items-center gap-3 rounded-[10px] px-3 text-[13.5px] font-bold text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5"><Cookie size={17} />Cookie preferences</button>
              </nav>
              <div className="mt-auto flex items-center justify-between border-t border-slate-200 pt-3 dark:border-white/10"><span className="text-xs font-semibold text-slate-500">Appearance</span><ThemeIconToggle /></div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <Dialog.Root open={authTarget !== null} onOpenChange={(isOpen) => { if (!isOpen) setAuthTarget(null); }}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-[90] bg-black/45 backdrop-blur-[2px]" />
            <Dialog.Content onCloseAutoFocus={(event) => { event.preventDefault(); (lastTriggerRef.current?.isConnected ? lastTriggerRef.current : accountTriggerRef.current)?.focus({ preventScroll: true }); }} className="fixed bottom-[max(16px,env(safe-area-inset-bottom))] left-1/2 z-[91] max-h-[calc(100dvh-32px)] w-[calc(100%-24px)] max-w-sm -translate-x-1/2 overflow-y-auto rounded-[32px] bg-white p-6 text-slate-950 shadow-2xl outline-none dark:bg-[#141414] dark:text-white">
              <div className="flex items-center justify-between"><LockKeyhole className="h-7 w-7 text-[#1d9bf0]" /><Dialog.Close aria-label="Close sign-in prompt" className="-mr-2 flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/5"><X size={23} /></Dialog.Close></div>
              <Dialog.Title className="mt-3 text-xl font-bold tracking-tight">{limitReached ? "There’s more on Studora" : "Make Studora yours"}</Dialog.Title>
              <Dialog.Description className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{limitReached ? "You’ve reached the end of this guest preview. Join to explore more resources and find your university community." : "You’re browsing as a guest. Sign in to open full documents, save resources and join the conversation."}</Dialog.Description>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <Link data-auth-continue href="/login" prefetch className="relative flex min-h-12 items-center justify-center rounded-full bg-slate-100 px-6 text-center text-sm font-bold dark:bg-white/10">Sign in<LinkSpinner /></Link>
                <Link data-auth-continue href="/signup" prefetch className="relative flex min-h-12 items-center justify-center rounded-full bg-[#1d9bf0] px-6 text-center text-sm font-bold text-white">Join Studora<LinkSpinner /></Link>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </StudentAccountDrawerContext.Provider>;
  }

  return (
    <StudentAccountDrawerContext.Provider value={value}>
      {children}
      {user ? <AccountDrawerContent
        open={open}
        onClose={() => setOpen(false)}
        user={user}
      /> : null}
    </StudentAccountDrawerContext.Provider>
  );
}

export function requestGuestAuthentication(href = "/login") {
  window.dispatchEvent(new CustomEvent("studora-guest-auth", { detail: href }));
}

export function useStudentAccountDrawer() {
  const context = useContext(StudentAccountDrawerContext);
  if (!context) {
    return { open: () => {}, user: null };
  }
  return context;
}

export function StudentAccountMenuTrigger({ className, size = 40 }: { className?: string; size?: number }) {
  const { open, user } = useStudentAccountDrawer();
  if (!user) return null;
  return <button type="button" onClick={open} aria-label="Open account menu" aria-haspopup="dialog" aria-controls="student-account-drawer" className={className}>
    <StudentAvatar name={user.name} imageUrl={user.imageUrl} initials={getInitials(user.name)} size={size} subscriptionBadge={user.subscriptionBadge} />
  </button>;
}
