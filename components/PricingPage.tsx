import Link from "next/link";
import { ArrowRight, Check, Sparkles } from "lucide-react";

import { startCheckout } from "@/app/billing/actions";
import Footer from "@/components/Footer";
import NavBar from "@/components/NavBar";
import PublicPageShell from "@/components/PublicPageShell";
import { getCurrentDbUser } from "@/lib/auth/current-user";
import { marketingConfig } from "@/lib/marketing-config";

const plans = [
	{
		name: "Free",
		slug: "free-monthly",
		price: "₦0",
		suffix: "/month",
		description:
			"A solid starting point for students who want their courses, materials, and revision flow in one place.",
		ctaLabel: "Start free",
		featured: false,
		features: [
			"Course workspace and dashboard access",
			"Save courses, materials, and useful posts",
			"Public study resources for your courses",
			"Use basic GPA and timetable planning tools",
			"Limited AI note summary previews",
			"Track core study updates in your feed",
		],
	},
	{
		name: "Pro",
		slug: "pro-monthly",
		price: "₦1,500",
		suffix: "/month",
		description:
			"For students who want more revision support and a smoother study workflow without jumping to the full Premium plan.",
		ctaLabel: "Choose Pro",
		featured: false,
		features: [
			"Everything in Free",
			"Higher monthly access to AI study tools",
			"Generate more quizzes from course materials",
			"Create more flashcard decks for revision",
			"Chat with more PDF notes and handouts",
			"Save more tool results and study activity",
			"Better resource discovery for your courses",
			"More flexible revision planning support",
		],
	},
	{
		name: "Premium",
		slug: "premium-monthly",
		price: "₦3,500",
		suffix: "/month",
		description:
			"For students who want more study power, better revision speed, and stronger support across their weekly workflow.",
		ctaLabel: "Upgrade to Premium",
		featured: true,
		features: [
			"Everything in Pro",
			"Expanded AI note summarizer access",
			"Expanded PDF chat, quiz, and flashcard usage",
			"Assignment analyzer for stronger submissions",
			"Past questions solver for exam practice",
			"Priority access to premium study materials",
			"Larger saved history for generated study work",
			"Fastest revision workflow across all tools",
			"Priority support for account and study issues",
			"Early access to selected new study features",
		],
	},
] as const;

const comparisonRows = [
	{
		label: "Course workspace",
		free: "Included",
		pro: "Included",
		premium: "Included",
	},
	{
		label: "AI summaries",
		free: "Limited previews",
		pro: "More monthly access",
		premium: "Expanded access",
	},
	{
		label: "PDF chat",
		free: "Limited",
		pro: "More documents",
		premium: "Expanded usage",
	},
	{
		label: "Quiz and flashcard generation",
		free: "Basic",
		pro: "More generations",
		premium: "Expanded generations",
	},
	{
		label: "Assignment analyzer",
		free: "Not included",
		pro: "Limited",
		premium: "Included",
	},
	{
		label: "Past questions solver",
		free: "Not included",
		pro: "Limited",
		premium: "Included",
	},
	{
		label: "Saved study history",
		free: "Basic",
		pro: "More room",
		premium: "Largest history",
	},
	{
		label: "Premium study materials",
		free: "Limited",
		pro: "More access",
		premium: "Priority access",
	},
] as const;

function PlanCta({
	plan,
	user,
	waitlistEnabled,
}: {
	plan: (typeof plans)[number];
	user: Awaited<ReturnType<typeof getCurrentDbUser>>;
	waitlistEnabled: boolean;
}) {
	const className = `inline-flex w-full items-center justify-center gap-2 rounded-[16px] px-5 py-3.5 text-[14px] font-semibold transition sm:w-auto ${
		plan.featured
			? "bg-[var(--student-accent)] text-white hover:bg-[var(--student-accent-strong)]"
			: "border border-[var(--student-border)] bg-white text-[var(--student-text)] hover:border-[var(--student-border-strong)]"
	}`;

	if (waitlistEnabled) {
		return (
			<Link href={marketingConfig.waitlistHref} className={className}>
				Join waitlist
				<ArrowRight className="h-4 w-4" strokeWidth={2.2} />
			</Link>
		);
	}

	if (user && plan.name !== "Free") {
		return (
			<form action={startCheckout.bind(null, plan.slug)}>
				<button type="submit" className={className}>
					{plan.ctaLabel}
					<ArrowRight className="h-4 w-4" strokeWidth={2.2} />
				</button>
			</form>
		);
	}

	return (
		<Link href={user ? "/student/home" : "/signup"} className={className}>
			{user ? "Go to dashboard" : plan.ctaLabel}
			<ArrowRight className="h-4 w-4" strokeWidth={2.2} />
		</Link>
	);
}

export default async function PricingPage() {
	const waitlistEnabled = marketingConfig.waitlistEnabled;
	const user = waitlistEnabled ? null : await getCurrentDbUser();

	return (
		<PublicPageShell className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.08),transparent_24%),radial-gradient(circle_at_85%_12%,rgba(6,182,212,0.08),transparent_20%),linear-gradient(180deg,#f8fafc_0%,#f4f7fb_100%)]">
			<NavBar />

			<main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pt-10">
				<section className="mx-auto max-w-[760px] text-center">
					<p className="inline-flex items-center rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
						{waitlistEnabled ? "Waitlist + Pricing" : "Pricing"}
					</p>
					<h1 className="mt-4 text-[2.2rem] font-semibold tracking-[-0.06em] text-[var(--student-text)] sm:text-[3rem]">
						{waitlistEnabled
							? "Planned pricing while early student interest is building."
							: "Simple plans for a calmer student workflow."}
					</h1>
					<p className="mt-4 text-[15px] leading-7 text-[var(--student-text-muted)] sm:text-[16px]">
						{waitlistEnabled
							? "The plans below show where Studora is headed. For now, the main move is to join the waitlist and help validate what students want most."
							: "Start free, organize your study life, and upgrade only if you want more powerful tools and deeper support."}
					</p>
				</section>

				<section className="mt-10 grid gap-4 lg:grid-cols-3">
					{plans.map((plan) => (
						<article
							key={plan.name}
							className={`rounded-[24px] border px-5 py-6 shadow-[0_16px_36px_rgba(15,23,42,0.05)] sm:px-6 sm:py-7 ${
								plan.featured
									? "border-[var(--student-accent-border)] bg-[linear-gradient(180deg,rgba(99,102,241,0.12)_0%,rgba(255,255,255,0.95)_34%)]"
									: "border-[var(--student-border)] bg-white/88"
							}`}
						>
							<div className="flex items-start justify-between gap-4">
								<div>
									<p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
										{plan.name}
									</p>
									<div className="mt-3 flex items-end gap-1">
										<span className="text-[2.4rem] font-semibold tracking-[-0.06em] text-[var(--student-text)] sm:text-[2.8rem]">
											{plan.price}
										</span>
										<span className="pb-1 text-[13px] text-[var(--student-text-muted)]">
											{plan.suffix}
										</span>
									</div>
								</div>

								{plan.featured ? (
									<span className="inline-flex items-center gap-1 rounded-full border border-[var(--student-accent-border)] bg-white/88 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--student-accent)]">
										<Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
										{waitlistEnabled ? "Early demand" : "Popular"}
									</span>
								) : null}
							</div>

							<p className="mt-4 text-[14px] leading-7 text-[var(--student-text-muted)]">
								{waitlistEnabled
									? `${plan.description} Join the waitlist to show interest in this tier and help us decide what ships first.`
									: plan.description}
							</p>

							<div className="mt-6">
								<PlanCta
									plan={plan}
									user={user}
									waitlistEnabled={waitlistEnabled}
								/>
							</div>

							<div className="mt-6 space-y-3 border-t border-[var(--student-border)] pt-5">
								{plan.features.map((feature) => (
									<div
										key={feature}
										className="flex items-start gap-3 text-[14px] text-[var(--student-text-muted)]"
									>
										<span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
											<Check className="h-3.5 w-3.5" strokeWidth={2.6} />
										</span>
										<span>{feature}</span>
									</div>
								))}
							</div>
						</article>
					))}
				</section>

				<section className="mt-10 rounded-[24px] border border-[var(--student-border)] bg-white/86 p-5 shadow-[0_16px_36px_rgba(15,23,42,0.05)] sm:p-6">
					<div className="max-w-[620px]">
						<p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
							Compare Plans
						</p>
						<h2 className="mt-3 text-[1.8rem] font-semibold tracking-[-0.05em] text-[var(--student-text)] sm:text-[2.2rem]">
							See what changes when you upgrade.
						</h2>
					</div>

					<div className="mt-6 overflow-x-auto rounded-[18px] border border-[var(--student-border)]">
						<div className="min-w-[620px]">
							<div className="grid grid-cols-[minmax(0,1.2fr)_minmax(88px,0.38fr)_minmax(88px,0.38fr)_minmax(88px,0.38fr)] bg-[var(--student-surface)] px-4 py-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--student-text-muted)] sm:px-5">
								<span>Feature</span>
								<span className="text-center">Free</span>
								<span className="text-center">Pro</span>
								<span className="text-center">Premium</span>
							</div>

							{comparisonRows.map((row, index) => (
								<div
									key={row.label}
									className={`grid grid-cols-[minmax(0,1.2fr)_minmax(88px,0.38fr)_minmax(88px,0.38fr)_minmax(88px,0.38fr)] px-4 py-4 text-[14px] sm:px-5 ${
										index !== comparisonRows.length - 1
											? "border-t border-[var(--student-border)]"
											: ""
									}`}
								>
									<span className="pr-3 text-[var(--student-text)]">
										{row.label}
									</span>
									<span className="text-center text-[var(--student-text-muted)]">
										{row.free}
									</span>
									<span className="text-center text-[var(--student-text-muted)]">
										{row.pro}
									</span>
									<span className="text-center font-medium text-[var(--student-accent)]">
										{row.premium}
									</span>
								</div>
							))}
						</div>
					</div>
				</section>

				<section className="mt-10 rounded-[24px] border border-[var(--student-accent-border)] bg-[linear-gradient(180deg,rgba(99,102,241,0.1)_0%,rgba(255,255,255,0.9)_100%)] px-5 py-7 sm:px-7 sm:py-8">
					<div className="max-w-[760px]">
						<p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
							{waitlistEnabled ? "Join Early" : "Keep It Flexible"}
						</p>
						<h2 className="mt-3 text-[1.8rem] font-semibold tracking-[-0.05em] text-[var(--student-text)] sm:text-[2.2rem]">
							{waitlistEnabled
								? "Join the waitlist and show which plan students actually want."
								: "Start free and upgrade only when it actually helps."}
						</h2>
						<p className="mt-3 text-[14px] leading-7 text-[var(--student-text-muted)] sm:text-[15px]">
							{waitlistEnabled
								? "Right now the strongest signal is interest. The waitlist helps validate demand before opening wider access or locking the plans in."
								: "The goal is to support students without making the product feel heavy. Use the free plan to get organized, then move up when you want more study power."}
						</p>
					</div>

					<div className="mt-6 flex flex-col gap-3 sm:flex-row">
						<Link
							href={waitlistEnabled ? marketingConfig.waitlistHref : "/signup"}
							className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-5 py-3 text-[14px] font-semibold text-white transition hover:bg-[var(--student-accent-strong)]"
						>
							{waitlistEnabled ? "Join waitlist" : "Start free"}
							<ArrowRight className="h-4 w-4" strokeWidth={2.2} />
						</Link>
						<Link
							href={marketingConfig.toolsHref}
							className="inline-flex items-center justify-center rounded-[14px] border border-[var(--student-border)] bg-white/88 px-5 py-3 text-[14px] font-semibold text-[var(--student-text)] transition hover:border-[var(--student-border-strong)] hover:bg-white"
						>
							{waitlistEnabled ? "See the product" : "Explore the tools"}
						</Link>
					</div>
				</section>
			</main>

			<Footer />
		</PublicPageShell>
	);
}
