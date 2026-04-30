"use client";

import { useState } from "react";
import { Plus, Bell, Eye, Pencil, Trash2, TrendingUp, Zap, Bug, Shield, Star } from "lucide-react";
import { AdminUploadModal } from "../_components/AdminUploadModal";

const stats = [
  { label: "Total Updates", value: "86", delta: "all time" },
  { label: "This Month", value: "4", delta: "+1 vs last" },
  { label: "Avg Read Rate", value: "71.4%", delta: "+3.2%" },
  { label: "Subscribers", value: "18.3K", delta: "+6.1%" },
] as const;

const updates = [
  { version: "v2.4.0", title: "AI Writing Assistant & Batch Approvals", type: "feature", date: "Apr 22, 2024", author: "Admin", readRate: "74%", status: "published", highlights: ["New AI writing assistant for students", "Admins can now bulk-approve submissions", "Improved search with semantic matching"] },
  { version: "v2.3.2", title: "Performance Improvements & Bug Fixes", type: "patch", date: "Apr 10, 2024", author: "Admin", readRate: "68%", status: "published", highlights: ["40% faster resource loading", "Fixed PDF preview crash on mobile", "Resolved duplicate notification issue"] },
  { version: "v2.3.0", title: "New Resource Categories & Tagging System", type: "feature", date: "Mar 28, 2024", author: "Admin", readRate: "79%", status: "published", highlights: ["6 new resource categories added", "Tag-based filtering on resource browser", "Lecturers can now create course collections"] },
  { version: "v2.2.5", title: "Security Patch — Authentication Hardening", type: "security", date: "Mar 15, 2024", author: "Admin", readRate: "61%", status: "published", highlights: ["Enforced 2FA for admin accounts", "Session token rotation on login", "Improved rate limiting on API endpoints"] },
  { version: "v2.5.0", title: "Mobile App & Offline Downloads", type: "feature", date: "—", author: "Admin", readRate: "—", status: "draft", highlights: ["Native iOS and Android app", "Offline resource access", "Push notifications for new resources"] },
] as const;

const typeIcon: Record<string, React.ElementType> = { feature: Star, patch: Bug, security: Shield };

export default function AdminUpdates() {
  const [uploadOpen, setUploadOpen] = useState(false);

  return (
    <div className="mx-auto w-full max-w-[1180px]">
      <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-slate-100">Updates</h1>
          <p className="mt-1 text-[13px] text-slate-400">Publish and manage platform version updates and changelogs.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex items-center gap-2 rounded-[10px] border border-[#233247] bg-[#111827] px-4 py-2 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)]"><Bell size={14} /> Notify Subscribers</button>
          <button type="button" onClick={() => setUploadOpen(true)} className="inline-flex items-center gap-2 rounded-[10px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 py-2 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600"><Plus size={14} /> New Update</button>
        </div>
      </div>
      <div className="mb-7 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">{stats.map((s)=><div key={s.label} className="rounded-[14px] border border-[#233247] bg-[#111827] p-[18px_20px] shadow-[0_12px_30px_rgba(0,0,0,0.22)] transition hover:-translate-y-px hover:border-indigo-500/24 hover:shadow-[0_18px_42px_rgba(0,0,0,0.28)]"><div className="font-mono text-[11px] uppercase tracking-[0.04em] text-slate-400">{s.label}</div><div className="mt-1 text-[26px] font-semibold leading-none tracking-[-0.02em] text-slate-100">{s.value}</div><div className="mt-2 flex items-center gap-1 font-mono text-[11px] text-slate-500"><TrendingUp size={10} className="text-indigo-400" /><span className="text-indigo-400">{s.delta}</span></div></div>)}</div>
      <div className="flex flex-col gap-3.5">
        {updates.map((u) => {
          const Icon = typeIcon[u.type] ?? Zap;
          const typeTone = u.type === "security" ? "border-indigo-500/24 bg-[rgba(99,102,241,0.14)] text-indigo-300" : u.type === "feature" ? "border-indigo-500/24 bg-[rgba(99,102,241,0.14)] text-indigo-200" : "border-white/10 bg-[#1e293b] text-slate-300";
          const statusTone = u.status === "published" ? "border-indigo-500/24 bg-[rgba(99,102,241,0.14)] text-indigo-200" : "border-[#233247] bg-transparent text-slate-600";
          return <div key={u.version} className="flex overflow-hidden rounded-[14px] border border-[#233247] bg-[#111827] shadow-[0_12px_30px_rgba(0,0,0,0.22)] backdrop-blur-xl"><div className={`w-1 shrink-0 ${u.status === "published" ? "bg-slate-600" : "bg-slate-800"}`} /><div className="flex flex-1 flex-col gap-5 p-5 lg:flex-row"><div className="w-[76px] shrink-0"><div className="mb-1.5 font-mono text-[13px] font-semibold tracking-[0.03em] text-slate-100">{u.version}</div><div className="font-mono text-[10px] tracking-[0.04em] text-slate-500">{u.date}</div></div><div className="flex-1"><div className="mb-2 flex flex-wrap items-center gap-2.5"><span className={`inline-flex items-center gap-1 rounded-full border px-[9px] py-[3px] font-mono text-[11px] font-medium tracking-[0.03em] ${typeTone}`}><Icon size={9} />{u.type.charAt(0).toUpperCase()+u.type.slice(1)}</span><span className={`inline-flex items-center rounded-full border px-[9px] py-[3px] font-mono text-[11px] font-medium tracking-[0.03em] ${statusTone}`}>{u.status.charAt(0).toUpperCase()+u.status.slice(1)}</span></div><div className="mb-2.5 text-[14px] font-semibold text-slate-100">{u.title}</div><ul className="flex flex-col gap-1">{u.highlights.map((h)=><li key={h} className="flex items-center gap-2 text-[12px] text-slate-400"><span className="h-1 w-1 shrink-0 rounded-full bg-slate-600" />{h}</li>)}</ul></div><div className="flex shrink-0 flex-col justify-between gap-4 text-left lg:text-right"><div><div className="mb-1 text-[10px] font-mono text-slate-500">Read Rate</div><div className="text-[18px] font-semibold text-slate-100">{u.readRate}</div><div className="mt-0.5 text-[11px] text-slate-500">by {u.author}</div></div><div className="flex items-center gap-1.5 lg:justify-end"><button className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#233247] text-slate-500 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300" title="View"><Eye size={12} /></button><button className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#233247] text-slate-500 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300" title="Edit"><Pencil size={12} /></button><button className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#233247] text-slate-500 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300" title="Delete"><Trash2 size={12} /></button></div></div></div></div>;
        })}
      </div>
      <AdminUploadModal
        open={uploadOpen}
        title="Upload update files"
        description="Upload release notes, changelog drafts, images, or supporting files to stage a platform update."
        accept=".md,.txt,.doc,.docx,.pdf,.png,.jpg,.jpeg"
        onClose={() => setUploadOpen(false)}
      />
    </div>
  );
}
