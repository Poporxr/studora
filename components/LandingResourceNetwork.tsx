import {
  BarChart3,
  Bookmark,
  FileText,
  Heart,
  MessageCircle,
  Repeat2,
  School,
  UploadCloud,
  UserRoundCheck,
} from "lucide-react";

const feedItems = [
  {
    author: "Computer Science Dept.",
    handle: "@csc",
    title: "Data Structures Lecture Notes.pdf",
    body: "Comprehensive notes covering arrays, linked lists, stacks, queues, and exam-style examples.",
    school: "University of Lagos",
    tag: "CSC 203",
    meta: "200L",
    badge: "Lecture Note",
    stats: { comments: "15", reposts: "81", likes: "243", views: "12K" },
    tone: "bg-violet-600",
    initials: "CS",
  },
  {
    author: "Michael Tunde",
    handle: "@michael_tunde",
    title: "Thermodynamics Past Questions 2021-2024",
    body: "Solved questions with worked steps, marking hints, and common mistakes to avoid.",
    school: "Federal University of Technology",
    tag: "MEE 312",
    meta: "300L",
    badge: "Past Question",
    stats: { comments: "22", reposts: "104", likes: "390", views: "18K" },
    tone: "bg-blue-600",
    initials: "MT",
  },
] as const;

const featureCards = [
  {
    title: "Post resources like updates",
    description: "Upload notes, handouts, lab guides, and past questions into a feed students can react to.",
    icon: UploadCloud,
  },
  {
    title: "Open contributor profiles",
    description: "See uploads, saves, activity, badges, and the resources a person or department has shared.",
    icon: UserRoundCheck,
  },
  {
    title: "Preview before downloading",
    description: "Open PDF previews, related resources, quick actions, saves, shares, and downloads.",
    icon: FileText,
  },
] as const;

function FeedCard({ item }: { item: (typeof feedItems)[number] }) {
  return (
    <article className="rounded-[14px] border border-[var(--student-border)] bg-white/80 p-3">
      <div className="flex gap-2.5">
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${item.tone} text-[10px] font-semibold text-white ring-2 ring-white`}
        >
          {item.initials}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
            <p className="truncate text-[12.5px] font-medium text-[var(--student-text)]">
              {item.author}
            </p>
            <span className="text-[11.5px] text-[var(--student-text-muted)]">
              {item.handle}
            </span>
            <span className="text-[11.5px] text-[var(--student-text-soft)]">.</span>
            <span className="text-[11.5px] text-[var(--student-text-muted)]">
              2h
            </span>
          </div>

          <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[11px] text-[var(--student-text-muted)]">
            <School className="h-3 w-3 shrink-0 text-[var(--student-text-soft)]" />
            <span className="truncate">{item.school}</span>
          </div>

          <div className="mt-2 flex flex-wrap gap-1">
            {[item.tag, item.meta].map((tag) => (
              <span
                key={tag}
                className="rounded-[6px] bg-[var(--student-accent-soft)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--student-accent)]"
              >
                {tag}
              </span>
            ))}
          </div>

          <h3 className="mt-2.5 truncate text-[13px] font-medium leading-snug text-[var(--student-text)]">
            {item.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-[12px] leading-5 text-[var(--student-text-muted)]">
            {item.body}
          </p>

          <div className="mt-2.5 overflow-hidden rounded-[11px] border border-[var(--student-border)] bg-[var(--student-surface-alt)]">
            <div className="flex items-stretch">
              <div className="flex w-11 shrink-0 items-center justify-center border-r border-[var(--student-border)] bg-white py-3">
                <span className="flex h-7 w-6 items-center justify-center rounded-[5px] bg-red-500 text-[7.5px] font-black text-white">
                  PDF
                </span>
              </div>
              <div className="min-w-0 flex-1 px-3 py-2.5">
                <p className="truncate text-[11.5px] font-medium text-[var(--student-text)]">
                  {item.badge}
                </p>
                <p className="mt-0.5 line-clamp-1 text-[10.5px] leading-4 text-[var(--student-text-muted)]">
                  Preview the file, save it, download it, or open the full discussion.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-2 flex items-center gap-0.5 text-[11px] font-medium text-[var(--student-text-soft)]">
            <span className="inline-flex items-center gap-1 rounded-full px-1.5 py-1">
              <MessageCircle className="h-3.5 w-3.5" />
              {item.stats.comments}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full px-1.5 py-1">
              <Repeat2 className="h-3.5 w-3.5" />
              {item.stats.reposts}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full px-1.5 py-1">
              <Heart className="h-3.5 w-3.5" />
              {item.stats.likes}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full px-1.5 py-1">
              <BarChart3 className="h-3.5 w-3.5" />
              {item.stats.views}
            </span>
            <span className="flex-1" />
            <Bookmark className="h-3.5 w-3.5 text-[var(--student-accent)]" />
          </div>
        </div>
      </div>
    </article>
  );
}

export default function LandingResourceNetwork() {
  return (
    <section id="resources" className="mt-16 scroll-mt-28 sm:mt-20">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-14">
        <div>
          <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
            Resource network
          </p>

          <h2 className="mb-3 text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2.2rem]">
            Academic resources, shared like a campus feed.
          </h2>

          <p className="mb-7 max-w-[48ch] text-[14px] leading-7 text-[var(--student-text-muted)]">
            Studora is now centered on helping students discover, upload, discuss,
            save, preview, and download school materials. Your home feed can show
            resources from your university and useful materials from other Nigerian
            universities.
          </p>

          <div className="grid gap-2.5">
            {featureCards.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="flex gap-3 rounded-[14px] border border-[var(--student-border)] bg-white/80 p-3"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-blue-50 text-blue-700">
                    <Icon className="h-4 w-4" strokeWidth={2} />
                  </span>
                  <div>
                    <h3 className="text-[13.5px] font-medium text-[var(--student-text)]">
                      {feature.title}
                    </h3>
                    <p className="mt-1 text-[12.5px] leading-6 text-[var(--student-text-muted)]">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid gap-2.5">
          {feedItems.map((item) => (
            <FeedCard key={item.title} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}
