"use client";

import { useClerk } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, BarChart3, CircleHelp, Layers3, LogOut, Settings } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Spinner } from "@/components/ui/spinner";
import type { StudentSession } from "../../student-shell-client";
import {
	isStudentNavItemActive,
	studentNavItems,
} from "./student-nav-config";
import type { StudentNavItem } from "./student-nav-config";
import { useStudentNotifications } from "./student-notifications";
import { StudoraLogo } from "./studora-logo";

function StudentNavLink({
	item,
	pathname,
}: {
	item: StudentNavItem;
	pathname: string;
}) {
	const isCoursesItem =
		item.href === "/student/courses" ||
		item.href === "/student/resources" ||
		item.label.toLowerCase() === "resources" ||
		item.label.toLowerCase() === "courses";

	const href = isCoursesItem ? "/student/courses" : item.href;
	const Icon = isCoursesItem ? Layers3 : item.icon;
	const label = isCoursesItem ? "Courses" : item.label;

	const active =
		isStudentNavItemActive(pathname, item) ||
		(isCoursesItem &&
			(pathname === "/student/courses" ||
				pathname.startsWith("/student/courses/") ||
				pathname === "/student/resources" ||
				pathname.startsWith("/student/resources/")));

  return (
    <Link
      href={href}
      title={label}
      aria-current={active ? "page" : undefined}
      className={`group flex min-h-[40px] flex-col items-center justify-center gap-1 rounded-[10px] px-2 py-2 text-[13.5px] font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:focus-visible:ring-white/20 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3 ${
        active
          ? "bg-transparent font-black text-slate-950 dark:text-white"
          : "text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
      }`}
    >
      <span className="relative flex shrink-0 items-center justify-center">
        <Icon
          className={`h-[18px] w-[18px] transition-all duration-150 ${
            active
              ? "fill-current text-slate-950 dark:text-white"
              : "fill-none text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-300"
          }`}
          strokeWidth={active ? 2.8 : 2.2}
        />
        {item.showIndicator && !active ? (
          <span className="absolute right-0 top-0 h-1.5 w-1.5 rounded-full bg-red-400" />
        ) : null}
      </span>
      <span className="max-w-full truncate text-[9.5px] leading-none lg:flex-1 lg:text-[13.5px] lg:leading-normal">
        {label}
      </span>
    </Link>
  );
}

function SidebarNotificationsButton() {
	const { open, unreadCount } = useStudentNotifications();

  return (
    <button
      type="button"
      onClick={open}
      title="Notifications"
      aria-haspopup="dialog"
      aria-controls="student-notifications-panel"
      className="group flex min-h-[40px] w-full flex-col items-center justify-center gap-1 rounded-[10px] px-2 py-2 text-left text-[13.5px] font-bold text-slate-500 transition-all duration-150 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-200 dark:focus-visible:ring-white/20 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3"
    >
      <span className="relative flex shrink-0 items-center justify-center">
        <Bell
          className="h-[18px] w-[18px] fill-none text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-300"
          strokeWidth={2.2}
        />
        {unreadCount > 0 ? (
          <span className="absolute right-0 top-0 h-1.5 w-1.5 rounded-full bg-red-400" />
        ) : null}
      </span>
      <span className="max-w-full truncate text-[9.5px] leading-none lg:flex-1 lg:text-[13.5px] lg:leading-normal">
        Notifications
      </span>
      {unreadCount > 0 ? (
        <span className="hidden rounded-full bg-slate-950 px-1.5 py-0.5 text-[10px] font-black text-white dark:bg-white dark:text-slate-950 lg:block">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      ) : null}
    </button>
  );
}

export function StudentSidebar({ user: _user }: { user: StudentSession }) {
	void _user;

	const { signOut } = useClerk();
	const { showToast } = useToast();
	const pathname = usePathname();
	const [isSigningOut, setIsSigningOut] = useState(false);
	const settingsActive =
		(pathname === "/student/settings" || pathname.startsWith("/student/settings/")) &&
		!pathname.startsWith("/student/settings/statistics");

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
		<aside className="hidden h-full w-[96px] shrink-0 flex-col border-r border-slate-200/80 bg-[#f5f5f5] text-slate-950 transition-colors duration-300 md:flex lg:w-[264px] dark:border-white/[0.06] dark:bg-[#0d0d0d] dark:text-white">
			<div className="flex shrink-0 items-center justify-center gap-2.5 px-3 py-4 lg:justify-start lg:px-4">
				<Link
					href="/student/home"
					className="flex min-w-0 items-center justify-center gap-2 lg:justify-start"
					title="Studora home"
				>
					<StudoraLogo
						compact
						symbolOnly
						className="h-9 w-9 text-[var(--student-text)] lg:hidden"
					/>
					<StudoraLogo
						compact
						className="hidden h-8 w-auto text-[var(--student-text)] lg:block"
					/>
				</Link>
			</div>

			<div className="no-scrollbar flex flex-1 flex-col gap-4 overflow-y-auto px-3 pb-3 pt-2">
				<nav aria-label="Student navigation" className="space-y-0.5">
					{studentNavItems.map((item) => (
						<StudentNavLink
							key={item.href}
							item={item}
							pathname={pathname}
						/>
					))}
					<SidebarNotificationsButton />
				</nav>

				<nav aria-label="Activity" className="border-t border-slate-200/80 pt-3 dark:border-white/[0.06]">
					<p className="hidden px-3 pb-1.5 text-[10.5px] font-black uppercase tracking-[0.12em] text-slate-400 dark:text-slate-600 lg:block">
						Activity
					</p>
					<Link
						href="/student/settings/statistics"
						aria-current={pathname.startsWith("/student/settings/statistics") ? "page" : undefined}
						className={`group flex min-h-[40px] flex-col items-center justify-center gap-1 rounded-[10px] px-2 py-2 text-[13.5px] font-bold transition-all duration-150 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3 ${
							pathname.startsWith("/student/settings/statistics")
								? "text-slate-950 dark:text-white"
								: "text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
						}`}
					>
						<BarChart3 className="h-[18px] w-[18px]" strokeWidth={2.4} />
						<span className="max-w-full truncate text-[9.5px] leading-none lg:flex-1 lg:text-[13.5px] lg:leading-normal">
							Activity
						</span>
					</Link>
				</nav>

				<nav aria-label="Settings" className="border-t border-slate-200/80 pt-3 dark:border-white/[0.06]">
					<p className="hidden px-3 pb-1.5 text-[10.5px] font-black uppercase tracking-[0.12em] text-slate-400 dark:text-slate-600 lg:block">
						Settings
					</p>
					<div className="space-y-0.5">
						<Link
							href="/student/settings"
							aria-current={settingsActive ? "page" : undefined}
							className={`group flex min-h-[40px] flex-col items-center justify-center gap-1 rounded-[10px] px-2 py-2 text-[13.5px] font-bold transition-all duration-150 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3 ${
								settingsActive
									? "text-slate-950 dark:text-white"
									: "text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
							}`}
						>
							<Settings className="h-[18px] w-[18px]" strokeWidth={2.4} />
							<span className="max-w-full truncate text-[9.5px] leading-none lg:flex-1 lg:text-[13.5px] lg:leading-normal">
								Settings
							</span>
						</Link>
						<Link
							href="/contact"
							className="group flex min-h-[40px] flex-col items-center justify-center gap-1 rounded-[10px] px-2 py-2 text-[13.5px] font-bold text-slate-500 transition-all duration-150 hover:bg-slate-100 hover:text-slate-800 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
						>
							<CircleHelp className="h-[18px] w-[18px]" strokeWidth={2.4} />
							<span className="max-w-full truncate text-[9.5px] leading-none lg:flex-1 lg:text-[13.5px] lg:leading-normal">
								Help
							</span>
						</Link>
					</div>
				</nav>
			</div>

			<div className="shrink-0 px-3 py-2.5">
				<button
					type="button"
					onClick={handleSignOut}
					disabled={isSigningOut}
					aria-busy={isSigningOut}
					title={isSigningOut ? "Signing out" : "Log out"}
					className="group flex min-h-11 w-full flex-col items-center justify-center gap-1 rounded-[8px] px-2 py-2 text-left text-[15px] font-black text-red-400 transition hover:bg-red-500/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200 disabled:cursor-not-allowed disabled:opacity-75 lg:flex-row lg:justify-start lg:gap-3"
				>
					{isSigningOut ? (
						<Spinner className="h-[23px] w-[23px] shrink-0 text-red-400" />
					) : (
						<LogOut
							className="h-5 w-5 shrink-0 fill-none text-red-400"
							strokeWidth={3}
						/>
					)}

					<span className="max-w-full truncate text-[10px] leading-none lg:flex-1 lg:text-[15px] lg:leading-normal">
						{isSigningOut ? "Signing out..." : "Log out"}
					</span>
				</button>
			</div>
		</aside>
	);
}
