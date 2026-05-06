"use client";

import { useTime } from "react-timer-hook";

function padTimePart(value: number) {
  return value.toString().padStart(2, "0");
}

export function AdminDashboardClock() {
  const { hours, minutes, seconds, ampm } = useTime({
    format: "12-hour",
    interval: 1000,
  });

  const now = new Date();
  const dateStr = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const displayHour = hours === 0 ? 12 : hours;
  const timeStr = `${displayHour}:${padTimePart(minutes)}:${padTimePart(seconds)} ${(ampm ?? "").toUpperCase()}`;

  return (
    <p className="font-mono text-[12px] text-slate-500" suppressHydrationWarning>
      {dateStr} <span className="mx-1.5 text-[#1a2640]">&bull;</span> {timeStr}
    </p>
  );
}


