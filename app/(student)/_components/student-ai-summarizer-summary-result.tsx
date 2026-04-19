export function StudentAiSummarizerSummaryResult({
  content,
}: {
  content: string;
}) {
  return (
    <div>
      <p className="mb-3 text-[13px] font-semibold text-slate-950">Key points</p>
      <ul className="space-y-2.5">
        {content
          .split("\n")
          .filter(Boolean)
          .map((line, index) => (
            <li key={index} className="flex items-start gap-2.5">
              <span className="mt-0.5 shrink-0 text-indigo-600">•</span>
              <span className="text-[13px] leading-relaxed text-slate-600">
                {line}
              </span>
            </li>
          ))}
      </ul>
    </div>
  );
}
