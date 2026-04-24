"use client";

import { Save, Globe, Bell, Shield, Mail, Database, Palette, Key } from "lucide-react";
import { useState } from "react";

const sections = [
  { id: "general", label: "General", icon: Globe },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: Shield },
  { id: "email", label: "Email", icon: Mail },
  { id: "storage", label: "Storage", icon: Database },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "api", label: "API Keys", icon: Key },
] as const;

function Toggle({ defaultChecked = true }: { defaultChecked?: boolean }) {
  const [on, setOn] = useState(defaultChecked);
  return <button type="button" onClick={() => setOn((value) => !value)} className={`relative h-[22px] w-10 shrink-0 rounded-full transition ${on ? "bg-white" : "bg-slate-800"}`}><span className={`absolute top-[3px] h-4 w-4 rounded-full transition-all ${on ? "left-[21px] bg-black" : "left-[3px] bg-slate-600"}`} /></button>;
}

function Field({ label, sub, defaultValue, type = "text" }: { label: string; sub?: string; defaultValue?: string; type?: string }) {
  return <div className="mb-[18px]"><label className="mb-1 block text-[13px] font-medium text-slate-100">{label}</label>{sub ? <p className="mb-2 text-[12px] text-slate-500">{sub}</p> : null}<input type={type} defaultValue={defaultValue} className="w-full rounded-[10px] border border-[#233247] bg-[#111827] px-3 py-2 text-[13px] text-slate-100 outline-none transition focus:border-indigo-500/24" /></div>;
}

function ToggleRow({ label, sub, defaultChecked = true }: { label: string; sub?: string; defaultChecked?: boolean }) {
  return <div className="mb-4 flex items-center justify-between gap-5"><div><div className="text-[13px] font-medium text-slate-100">{label}</div>{sub ? <div className="mt-0.5 text-[12px] text-slate-500">{sub}</div> : null}</div><Toggle defaultChecked={defaultChecked} /></div>;
}

function SaveButton() {
  return <button className="inline-flex items-center gap-2 rounded-[10px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 py-2 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600"><Save size={14} /> Save Changes</button>;
}

export default function AdminSettings() {
  const [active, setActive] = useState("general");
  const card = "rounded-[14px] border border-[#233247] bg-[#111827] shadow-[0_12px_30px_rgba(0,0,0,0.22)] backdrop-blur-xl";
  const cardHeader = "flex flex-col gap-3 border-b border-[#233247] px-5 py-[18px] sm:flex-row sm:items-center sm:justify-between";
  const cardTitle = "text-[14px] font-semibold text-slate-100";
  const cardSub = "mt-0.5 text-[12px] text-slate-500";

  return (
    <div className="mx-auto w-full max-w-[1180px]">
      <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between"><div><h1 className="text-[22px] font-semibold tracking-[-0.02em] text-slate-100">Settings</h1><p className="mt-1 text-[13px] text-slate-400">Configure platform behaviour, integrations, and preferences.</p></div></div>
      <div className="grid items-start gap-5 lg:grid-cols-[200px_minmax(0,1fr)]">
        <div className={`${card} p-2.5`}>
          {sections.map((s) => {
            const Icon = s.icon;
            const isActive = active === s.id;
            return <button key={s.id} type="button" onClick={() => setActive(s.id)} className={`mb-0.5 flex w-full items-center gap-2.5 rounded-[6px] border px-2.5 py-2 text-left text-[13px] transition ${isActive ? "border-indigo-500/24 bg-[rgba(99,102,241,0.14)] text-slate-100" : "border-transparent text-slate-400 hover:bg-[#1e293b] hover:text-slate-100"}`}><Icon size={14} className="shrink-0" />{s.label}</button>;
          })}
        </div>

        <div className={card}>
          {active === "general" ? <><div className={cardHeader}><div><div className={cardTitle}>General Settings</div><div className={cardSub}>Basic platform configuration</div></div></div><div className="p-5"><Field label="Platform Name" defaultValue="Campus Resource" /><Field label="Platform URL" defaultValue="https://campusresource.edu.ng" /><Field label="Support Email" defaultValue="support@campusresource.edu.ng" type="email" /><Field label="Default Language" defaultValue="English (Nigeria)" /><div className="mb-[18px]"><label className="mb-1 block text-[13px] font-medium text-slate-100">Timezone</label><select className="min-w-[130px] appearance-none rounded-[10px] border border-[#233247] bg-[#111827] px-3 py-2 pr-7 text-[13px] text-slate-300 outline-none"><option>Africa/Lagos (WAT, UTC+1)</option><option>UTC</option></select></div><SaveButton /></div></> : null}
          {active === "notifications" ? <><div className={cardHeader}><div><div className={cardTitle}>Notification Settings</div><div className={cardSub}>Control what admins are notified about</div></div></div><div className="p-5"><ToggleRow label="New Submission Alert" sub="Notify when a user submits a new resource" /><ToggleRow label="Flagged Content Alert" sub="Notify when content is flagged for review" /><ToggleRow label="New User Registration" sub="Notify on each new user signup" defaultChecked={false} /><ToggleRow label="Payment Received" sub="Notify when a subscription payment is processed" /><ToggleRow label="System Health Alerts" sub="Notify on service degradation or failures" /><ToggleRow label="Weekly Summary Email" sub="Receive a weekly digest of platform activity" /><SaveButton /></div></> : null}
          {active === "security" ? <><div className={cardHeader}><div><div className={cardTitle}>Security Settings</div><div className={cardSub}>Access control and authentication options</div></div></div><div className="p-5"><ToggleRow label="Two-Factor Authentication (Admin)" sub="Require 2FA for all admin accounts" /><ToggleRow label="Force 2FA for Premium Users" sub="Require 2FA for premium subscribers" defaultChecked={false} /><ToggleRow label="Session Timeout" sub="Auto-logout after 30 minutes of inactivity" /><ToggleRow label="IP Allowlist for Admin Panel" sub="Restrict admin access to specific IP ranges" defaultChecked={false} /><ToggleRow label="Audit Logging" sub="Log all admin actions to audit trail" /><div className="mt-2"><Field label="Max Login Attempts" defaultValue="5" type="number" sub="Lock account after this many failed attempts" /><Field label="Password Minimum Length" defaultValue="8" type="number" /></div><SaveButton /></div></> : null}
          {active === "email" ? <><div className={cardHeader}><div><div className={cardTitle}>Email Settings</div><div className={cardSub}>SMTP configuration for outbound email</div></div></div><div className="p-5"><Field label="SMTP Host" defaultValue="smtp.mailgun.org" /><Field label="SMTP Port" defaultValue="587" type="number" /><Field label="SMTP Username" defaultValue="postmaster@campusresource.edu.ng" /><Field label="SMTP Password" defaultValue="••••••••••••••" type="password" /><Field label="From Name" defaultValue="Campus Resource" /><Field label="From Address" defaultValue="noreply@campusresource.edu.ng" type="email" /><div className="flex flex-wrap gap-2.5"><button className="inline-flex items-center gap-2 rounded-[10px] border border-[#233247] bg-[#111827] px-4 py-2 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)]">Send Test Email</button><SaveButton /></div></div></> : null}
          {active === "storage" ? <><div className={cardHeader}><div><div className={cardTitle}>Storage Settings</div><div className={cardSub}>File storage and upload limits</div></div></div><div className="p-5"><div className="mb-[18px] rounded-[10px] border border-[#233247] bg-[#111827] px-4 py-3.5"><div className="mb-2 flex items-center justify-between text-[13px] text-slate-100"><span>Storage Used</span><span className="font-mono">680 GB / 1 TB</span></div><div className="h-1.5 overflow-hidden rounded-full bg-[rgba(15,23,42,0.92)]"><div className="h-full w-[68%] rounded-full bg-slate-600" /></div><div className="mt-1.5 font-mono text-[11px] text-slate-500">68% used · 320 GB remaining</div></div><Field label="Max File Size (MB)" defaultValue="50" type="number" sub="Maximum size for a single resource upload" /><Field label="Max Storage Per User (MB)" defaultValue="500" type="number" sub="Per-user upload quota" /><ToggleRow label="Auto-compress Images" sub="Compress uploaded images to save space" /><ToggleRow label="Virus Scanning" sub="Scan all uploaded files for malware" /><div className="mb-4"><label className="mb-1 block text-[13px] font-medium text-slate-100">Allowed File Types</label><div className="flex flex-wrap gap-1.5">{["PDF", "DOCX", "PPTX", "ZIP", "MP4", "PNG", "JPG"].map((t)=><span key={t} className="cursor-pointer inline-flex items-center rounded-full border border-white/10 bg-[#1e293b] px-[9px] py-[3px] font-mono text-[11px] font-medium tracking-[0.03em] text-slate-300">{t}</span>)}<span className="cursor-pointer inline-flex items-center rounded-full border border-[#233247] bg-transparent px-[9px] py-[3px] font-mono text-[11px] font-medium tracking-[0.03em] text-slate-600">+ Add type</span></div></div><SaveButton /></div></> : null}
          {active === "appearance" ? <><div className={cardHeader}><div><div className={cardTitle}>Appearance</div><div className={cardSub}>Customize the look of the admin panel and student portal</div></div></div><div className="p-5"><Field label="Platform Logo URL" defaultValue="/logo.svg" sub="Displayed in the sidebar and emails" /><Field label="Favicon URL" defaultValue="/favicon.ico" /><div className="mb-[18px]"><label className="mb-1 block text-[13px] font-medium text-slate-100">Default Theme</label><select className="min-w-[130px] appearance-none rounded-[10px] border border-[#233247] bg-[#111827] px-3 py-2 pr-7 text-[13px] text-slate-300 outline-none"><option>Dark (Default)</option><option>Light</option><option>System</option></select></div><ToggleRow label="Allow Users to Switch Theme" sub="Let students choose light or dark mode" /><ToggleRow label="Show Platform Version" sub="Display version number in sidebar footer" defaultChecked={false} /><SaveButton /></div></> : null}
          {active === "api" ? <><div className={cardHeader}><div><div className={cardTitle}>API Keys</div><div className={cardSub}>Manage keys for external integrations</div></div></div><div className="p-5">{[{ name: "OpenAI API Key", sub: "Used for AI Writing Assistant and Smart Summarizer", masked: "sk-••••••••••••••••••••••4a2f" }, { name: "Paystack Secret Key", sub: "Used for processing subscription payments", masked: "sk_live_••••••••••••••••••2c9d" }, { name: "Mailgun API Key", sub: "Used for sending transactional emails", masked: "key-••••••••••••••••••••••7b1e" }, { name: "Cloudinary API Key", sub: "Used for image storage and transformation", masked: "••••••••••••••••3f8a" }].map((k)=><div key={k.name} className="mb-[18px] rounded-[10px] border border-[#233247] bg-[#111827] px-4 py-3.5"><div className="mb-2 flex flex-wrap items-start justify-between gap-3"><div><div className="text-[13px] font-medium text-slate-100">{k.name}</div><div className="mt-0.5 text-[11px] text-slate-500">{k.sub}</div></div><button className="rounded-[10px] border border-[#233247] bg-[#111827] px-3 py-1.5 text-[11px] font-medium text-slate-100 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)]">Rotate</button></div><div className="rounded-[6px] border border-[#233247] bg-[rgba(15,23,42,0.92)] px-2.5 py-[7px] font-mono text-[12px] text-slate-500">{k.masked}</div></div>)}<button className="inline-flex items-center gap-2 rounded-[10px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 py-2 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600"><Key size={14} /> Add New Key</button></div></> : null}
        </div>
      </div>
    </div>
  );
}
