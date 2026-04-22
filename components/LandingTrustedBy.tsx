"use client";

import { useEffect, useRef } from "react";
import { BadgeCheck, Building2, LibraryBig, School2 } from "lucide-react";

const trustedPartners = [
  {
    name: "Scholars Guild",
    mark: "SG",
    note: "Academic support",
    tone: "bg-[var(--student-accent-soft)] text-[var(--student-accent)]",
  },
  {
    name: "Campus Union",
    mark: "CU",
    note: "Student services",
    tone: "bg-cyan-500/10 text-cyan-700",
  },
  {
    name: "Study Senate",
    mark: "SS",
    note: "Peer learning",
    tone: "bg-emerald-500/10 text-emerald-700",
  },
  {
    name: "Learning Board",
    mark: "LB",
    note: "Academic planning",
    tone: "bg-amber-500/10 text-amber-700",
  },
  {
    name: "Uni Network",
    mark: "UN",
    note: "Campus community",
    tone: "bg-indigo-500/10 text-indigo-700",
  },
  {
    name: "Course Circle",
    mark: "CC",
    note: "Shared resources",
    tone: "bg-sky-500/10 text-sky-700",
  },
] as const;

function TrustedCard({
  partner,
  index,
}: {
  partner: (typeof trustedPartners)[number];
  index: number;
}) {
  return (
    <div className="w-[220px] shrink-0 rounded-[16px] border border-[var(--student-border)] bg-white/78 px-3 py-3 shadow-[0_10px_28px_rgba(15,23,42,0.04)] backdrop-blur-sm sm:w-[240px]">
      <div className="flex items-center gap-2.5">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-[12px] font-semibold ${partner.tone}`}
        >
          {partner.mark}
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold tracking-tight text-[var(--student-text)] sm:text-[14px]">
            {partner.name}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-[var(--student-text-muted)]">
            {partner.note}
          </p>
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-1.5 text-[10px] text-[var(--student-text-soft)]">
        {index % 3 === 0 ? (
          <School2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2.1} />
        ) : index % 3 === 1 ? (
          <LibraryBig className="h-3.5 w-3.5 shrink-0" strokeWidth={2.1} />
        ) : (
          <Building2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2.1} />
        )}
        <span className="truncate">Academic ecosystem partner</span>
      </div>
    </div>
  );
}

function TrustedMarqueeRow({
  items,
  direction,
  speed = 28,
}: {
  items: readonly (typeof trustedPartners)[number][];
  direction: "left" | "right";
  speed?: number;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const track = trackRef.current;

    if (!track) {
      return;
    }

    let frameId = 0;
    let lastTime = 0;
    let offset = 0;

    const step = (time: number) => {
      if (!track) {
        return;
      }

      if (lastTime === 0) {
        lastTime = time;
      }

      const delta = (time - lastTime) / 1000;
      lastTime = time;

      const distance = track.scrollWidth / 2;

      if (distance > 0) {
        offset = (offset + speed * delta) % distance;

        const translate =
          direction === "left" ? -offset : -(distance - offset);

        track.style.transform = `translate3d(${translate}px, 0, 0)`;
      }

      frameId = window.requestAnimationFrame(step);
    };

    frameId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [direction, speed]);

  const duplicated = [...items, ...items];

  return (
    <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
      <div ref={trackRef} className="flex w-max flex-nowrap gap-3 will-change-transform">
        {duplicated.map((partner, index) => (
          <TrustedCard
            key={`${direction}-${partner.name}-${index}`}
            partner={partner}
            index={index}
          />
        ))}
      </div>
    </div>
  );
}

export default function LandingTrustedBy() {
  const topRow = trustedPartners.slice(0, 3);
  const bottomRow = trustedPartners.slice(3);

  return (
    <section className="mt-12 py-2">
      <div className="mx-auto max-w-5xl">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--student-accent)] sm:px-3.5 sm:text-[11px]">
            <BadgeCheck className="h-3.5 w-3.5" strokeWidth={2.2} />
            Trusted By Student Communities
          </div>

          <h2 className="mt-4 text-[1.7rem] font-semibold tracking-[-0.05em] text-[var(--student-text)] sm:text-[2.15rem] lg:text-[2.45rem]">
            Built for focused learners, campus teams, and modern study culture.
          </h2>

          <p className="mx-auto mt-3 max-w-2xl px-2 text-[13px] leading-6 text-[var(--student-text-muted)] sm:px-0 sm:text-[15px] sm:leading-7">
            Studora feels educational first: organized, credible, and calm, with
            the polish of a modern product instead of a noisy generic SaaS page.
          </p>
        </div>

        <div className="mt-7 space-y-3 lg:hidden">
          <TrustedMarqueeRow items={topRow} direction="left" speed={26} />
          <TrustedMarqueeRow items={bottomRow} direction="right" speed={30} />
        </div>

        <div className="mt-8 hidden lg:block">
          <TrustedMarqueeRow items={trustedPartners} direction="left" speed={34} />
        </div>
      </div>
    </section>
  );
}
