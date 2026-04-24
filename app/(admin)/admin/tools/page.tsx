import { Plus, Eye, Pencil, ToggleLeft, ToggleRight, Cpu, Wand2, FileSearch, BrainCircuit, MessageSquare, TrendingUp, Users, Zap, Settings } from "lucide-react";

const stats = [
  { label: "Total Tools", value: "12", delta: "+2 new" },
  { label: "Active Tools", value: "9", delta: "75%" },
  { label: "AI Tool Usage", value: "12,847", delta: "+12.5%" },
  { label: "Unique Users", value: "4,201", delta: "+8.3%" },
] as const;

const tools = [
  { name: "AI Writing Assistant", description: "Helps students improve writing quality with AI-powered suggestions and grammar corrections.", icon: Wand2, category: "AI", users: 3842, usageThisWeek: "5,201", plan: "Premium", status: "active", version: "2.1.0" },
  { name: "Plagiarism Checker", description: "Scans submitted resources against a database to detect plagiarism and similarity.", icon: FileSearch, category: "Moderation", users: 2104, usageThisWeek: "3,847", plan: "All Plans", status: "active", version: "1.4.2" },
  { name: "Smart Summarizer", description: "Generates concise summaries of long PDFs and lecture notes using NLP models.", icon: BrainCircuit, category: "AI", users: 1903, usageThisWeek: "2,109", plan: "Premium", status: "active", version: "1.2.0" },
  { name: "Study Q&A Bot", description: "Answers course-related questions using a RAG pipeline on uploaded course materials.", icon: MessageSquare, category: "AI", users: 1241, usageThisWeek: "1,690", plan: "Premium", status: "active", version: "1.0.4" },
  { name: "Resource Recommender", description: "Recommends relevant resources to students based on their course and browsing history.", icon: Zap, category: "ML", users: 987, usageThisWeek: "4,302", plan: "All Plans", status: "active", version: "1.1.0" },
  { name: "Code Formatter", description: "Formats and highlights code snippets in uploaded documents for CS students.", icon: Cpu, category: "Utility", users: 412, usageThisWeek: "891", plan: "Free", status: "active", version: "1.0.1" },
  { name: "Lecture Transcriber", description: "Converts audio lecture recordings to searchable transcripts. Currently in beta.", icon: BrainCircuit, category: "AI", users: 0, usageThisWeek: "0", plan: "Premium", status: "inactive", version: "0.9.0-beta" },
] as const;

export default function AdminTools() {
  return (
    <div className="mx-auto w-full max-w-[1180px]">
      <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-slate-100">Tools</h1>
          <p className="mt-1 text-[13px] text-slate-400">Configure and manage AI tools available on the platform.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex items-center gap-2 rounded-[10px] border border-[#233247] bg-[#111827] px-4 py-2 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)]"><Settings size={14} /> Configure API Keys</button>
          <button className="inline-flex items-center gap-2 rounded-[10px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 py-2 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600"><Plus size={14} /> Add Tool</button>
        </div>
      </div>
      <div className="mb-7 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">{stats.map((s)=><div key={s.label} className="rounded-[14px] border border-[#233247] bg-[#111827] p-[18px_20px] shadow-[0_12px_30px_rgba(0,0,0,0.22)] transition hover:-translate-y-px hover:border-indigo-500/24 hover:shadow-[0_18px_42px_rgba(0,0,0,0.28)]"><div className="font-mono text-[11px] uppercase tracking-[0.04em] text-slate-400">{s.label}</div><div className="mt-1 text-[26px] font-semibold leading-none tracking-[-0.02em] text-slate-100">{s.value}</div><div className="mt-2 flex items-center gap-1 font-mono text-[11px] text-slate-500"><TrendingUp size={10} className="text-indigo-400" /><span className="text-indigo-400">{s.delta}</span></div></div>)}</div>
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {tools.map((t) => {
          const Icon = t.icon;
          const badgeTone = (value: string) => value === "active" || value === "All Plans" || value === "Moderation" ? "border-indigo-500/24 bg-[rgba(99,102,241,0.14)] text-indigo-300" : value === "Premium" || value === "AI" ? "border-indigo-500/24 bg-[rgba(99,102,241,0.14)] text-indigo-200" : value === "inactive" ? "border-[#233247] bg-transparent text-slate-600" : "border-white/10 bg-[#1e293b] text-slate-300";
          return <div key={t.name} className="flex flex-col rounded-[14px] border border-[#233247] bg-[#111827] shadow-[0_12px_30px_rgba(0,0,0,0.22)] backdrop-blur-xl"><div className="flex-1 p-5"><div className="mb-3.5 flex items-start justify-between gap-3"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#233247] bg-[#111827] text-slate-400"><Icon size={18} /></div><div><div className="text-[14px] font-semibold text-slate-100">{t.name}</div><div className="mt-0.5 font-mono text-[10px] text-slate-500">v{t.version}</div></div></div><button className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#233247] text-slate-500 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)]" title={t.status==="active"?"Disable":"Enable"}>{t.status==="active"?<ToggleRight size={18} className="text-slate-300" />:<ToggleLeft size={18} className="text-slate-600" />}</button></div><p className="mb-3.5 text-[12px] leading-6 text-slate-400">{t.description}</p><div className="mb-4 flex flex-wrap gap-1.5">{[t.category,t.plan,t.status.charAt(0).toUpperCase()+t.status.slice(1)].map((label,index)=><span key={index} className={`inline-flex items-center rounded-full border px-[9px] py-[3px] font-mono text-[11px] font-medium tracking-[0.03em] ${badgeTone(index===2?t.status:label)}`}>{label}</span>)}</div><div className="grid grid-cols-2 gap-2.5 border-t border-[#233247] pt-3.5"><div className="flex items-center gap-1.5"><Users size={12} className="text-slate-500" /><span className="text-[12px] text-slate-400">{t.users.toLocaleString()} users</span></div><div className="flex items-center gap-1.5"><TrendingUp size={12} className="text-slate-500" /><span className="text-[12px] text-slate-400">{t.usageThisWeek} this week</span></div></div></div><div className="flex gap-2 border-t border-[#233247] px-5 py-3"><button className="flex-1 rounded-[10px] border border-[#233247] bg-[#111827] px-4 py-2 text-[12px] font-medium text-slate-100 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)]"><span className="inline-flex items-center justify-center gap-1.5"><Eye size={12} /> View Stats</span></button><button className="flex-1 rounded-[10px] border border-[#233247] bg-[#111827] px-4 py-2 text-[12px] font-medium text-slate-100 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)]"><span className="inline-flex items-center justify-center gap-1.5"><Pencil size={12} /> Configure</span></button></div></div>;
        })}
      </div>
    </div>
  );
}
