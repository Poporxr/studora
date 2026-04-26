import { ClipboardCheck } from "lucide-react";

export function StudentPastQuestionsSolverResult({
  content,
}: {
  content: string;
}) {
  return (
    <div>
      {/* Header */}
      <div className="mb-4 flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-indigo-100 bg-indigo-50">
          <ClipboardCheck className="h-[15px] w-[15px] text-indigo-600" strokeWidth={2.1} />
        </div>
        <p className="text-[13px] font-bold text-slate-900">Solution steps</p>
      </div>

      {/* Steps */}
      <ol className="space-y-2.5">
        {content
          .split("\n")
          .filter(Boolean)
          .map((line, index) => (
            <li key={index} className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-indigo-200 bg-indigo-50 text-[11px] font-bold text-indigo-600">
                {index + 1}
              </span>
              <span className="pt-0.5 text-[13px] leading-relaxed text-slate-600">
                {line}
              </span>
            </li>
          ))}
      </ol>
    </div>
  );
}