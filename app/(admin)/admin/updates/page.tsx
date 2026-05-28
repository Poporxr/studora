import {
  CheckCircle2,
  ChevronDown,
  Plus,
  Search,
  Send,
} from "lucide-react";
import { AdminRowActions } from "../_components/AdminRowActions";

type UpdateAction = {
  label: string;
  href?: string;
  tone?: "default" | "danger";
};

const stats: Array<{
  label: string;
  value: string;
  delta: string;
  sub: string;
  icon: typeof CheckCircle2;
  tone: string;
}> = [];

const updates: Array<{
  id: string;
  title: string;
  audience: string;
  channel: string;
  type: string;
  status: string;
  author: string;
  scheduledFor: string;
  icon: typeof CheckCircle2;
  typeTone: string;
  statusTone: string;
}> = [];

function SelectFilter({ label }: { label: string }) {
  return (
    <button className="inline-flex h-9 items-center justify-between gap-3 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25">
      {label}
      <ChevronDown size={13} className="text-slate-500" />
    </button>
  );
}

function updateActions(update: (typeof updates)[number]) {
  const updateHref = `/admin/updates/${update.id.toLowerCase()}`;
  const actions: UpdateAction[] = [
    { label: "View update", href: updateHref },
    { label: "Edit update", href: `${updateHref}/edit` },
    { label: "Duplicate update" },
  ];

  if (update.status === "Scheduled") {
    actions.push({ label: "Unschedule update" });
  } else if (update.status === "Draft" || update.status === "Needs Review") {
    actions.push({ label: "Publish update" });
  } else {
    actions.push({ label: "Archive update" });
  }

  actions.push({ label: "Delete update", tone: "danger" });

  return actions;
}

export default function AdminUpdatesPage() {
  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Updates & Notifications
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Create announcements, schedule platform updates, and monitor delivery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Send size={14} />
            Broadcast Now
          </button>
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
            <Plus size={14} />
            New Update
          </button>
        </div>
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))]">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className="group relative overflow-hidden rounded-[14px] border border-white/[0.06] bg-[linear-gradient(180deg,#10172b_0%,#0b1120_100%)] px-3.5 py-3 transition hover:border-violet-400/20"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="truncate text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                  {stat.label}
                </p>
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border ${stat.tone}`}
                >
                  <stat.icon className="h-3 w-3" strokeWidth={2} />
                </div>
              </div>
              <div className="mt-2 flex items-end justify-between gap-2">
                <h3 className="text-[20px] font-semibold leading-none tracking-[-0.04em] text-slate-50">
                  {stat.value}
                </h3>
                <span className="inline-flex rounded-full bg-violet-500/10 px-1.5 py-0.5 text-[9.5px] font-semibold text-violet-300">
                  {stat.delta}
                </span>
              </div>
              <p className="mt-1 text-[10.5px] text-slate-500">{stat.sub}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="border-b border-[#1a2238] bg-[#10172b]/65 px-4 py-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]">
              <Search size={15} className="shrink-0 text-slate-500" />
              <input
                placeholder="Search updates, audiences..."
                className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <SelectFilter label="All Status" />
              <SelectFilter label="All Channels" />
              <SelectFilter label="All Audiences" />
            </div>
          </div>
        </div>

        <div className="overflow-hidden">
          <table className="w-full table-fixed border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[38%] border-b border-[#1a2238] px-4 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Update
                </th>
                <th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Audience
                </th>
                <th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Channel
                </th>
                <th className="w-[18%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Schedule
                </th>
                <th className="w-[10%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
                <th className="w-[6%] border-b border-[#1a2238] px-4 py-3 text-center text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {updates.map((update) => (
                <tr
                  key={update.id}
                  className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border ${update.typeTone}`}
                      >
                        <update.icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-medium text-slate-100">
                          {update.title}
                        </p>
                        <p className="mt-0.5 text-[10.5px] text-slate-500">
                          {update.type} by {update.author}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3.5">
                    <span className="inline-flex rounded-full border border-sky-500/18 bg-sky-500/14 px-2.5 py-0.5 text-[10.5px] text-sky-200">
                      {update.audience}
                    </span>
                  </td>
                  <td className="truncate px-3 py-3.5 text-[12px] text-slate-400">
                    {update.channel}
                  </td>
                  <td className="px-3 py-3.5 text-[12px] leading-5 text-slate-400">
                    {update.scheduledFor}
                  </td>
                  <td className="px-3 py-3.5">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${update.statusTone}`}
                    >
                      {update.status}
                    </span>
                  </td>
                  <td className="py-3.5 pl-2 pr-4">
                    <AdminRowActions
                      ariaLabel={`Open actions for ${update.title}`}
                      actions={updateActions(update)}
                      menuWidth="w-48"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}



