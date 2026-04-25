"use client";

import {
  Save,
  Globe,
  Bell,
  Shield,
  Mail,
  Database,
  Palette,
  Key,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Copy,
  RefreshCw,
} from "lucide-react";
import { useState } from "react";

const sections = [
  { id: "general", label: "General", desc: "Platform basics", icon: Globe },
  { id: "notifications", label: "Notifications", desc: "Alerts and updates", icon: Bell },
  { id: "security", label: "Security", desc: "Access rules", icon: Shield },
  { id: "email", label: "Email", desc: "Outbound mail", icon: Mail },
  { id: "storage", label: "Storage", desc: "Uploads and limits", icon: Database },
  { id: "appearance", label: "Appearance", desc: "Brand and theme", icon: Palette },
  { id: "api", label: "API Keys", desc: "Integrations", icon: Key },
] as const;

type SectionId = (typeof sections)[number]["id"];

function Toggle({ defaultChecked = true }: { defaultChecked?: boolean }) {
  const [on, setOn] = useState(defaultChecked);

  return (
    <button
      type="button"
      onClick={() => setOn((value) => !value)}
      className={`relative h-[24px] w-[44px] shrink-0 rounded-full border transition ${
        on
          ? "border-violet-400/30 bg-violet-600 shadow-[0_0_20px_rgba(124,58,237,0.22)]"
          : "border-white/10 bg-[#0b1020]"
      }`}
    >
      <span
        className={`absolute top-[3px] h-4 w-4 rounded-full bg-white transition-all ${
          on ? "left-[23px]" : "left-[4px] opacity-60"
        }`}
      />
    </button>
  );
}

function Field({
  label,
  sub,
  defaultValue,
  type = "text",
}: {
  label: string;
  sub?: string;
  defaultValue?: string;
  type?: string;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[12px] font-semibold text-slate-200">
        {label}
      </label>
      {sub ? <p className="mb-2 text-[11px] leading-relaxed text-slate-500">{sub}</p> : null}

      <input
        type={type}
        defaultValue={defaultValue}
        className="h-10 w-full rounded-[11px] border border-[#202b46] bg-[#080d1d] px-3 text-[13px] text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-violet-500/50 focus:ring-4 focus:ring-violet-500/10"
      />
    </div>
  );
}

function SelectField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-[12px] font-semibold text-slate-200">
        {label}
      </label>
      <select className="h-10 w-full appearance-none rounded-[11px] border border-[#202b46] bg-[#080d1d] px-3 text-[13px] text-slate-300 outline-none transition focus:border-violet-500/50 focus:ring-4 focus:ring-violet-500/10">
        {children}
      </select>
    </div>
  );
}

function ToggleRow({
  label,
  sub,
  defaultChecked = true,
}: {
  label: string;
  sub?: string;
  defaultChecked?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-5 rounded-[13px] border border-[#18243c] bg-[#090f20] px-4 py-3">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-slate-100">{label}</p>
        {sub ? <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{sub}</p> : null}
      </div>
      <Toggle defaultChecked={defaultChecked} />
    </div>
  );
}

function SaveButton() {
  return (
    <button className="inline-flex h-10 items-center justify-center gap-2 rounded-[11px] bg-gradient-to-br from-violet-500 to-violet-700 px-4 text-[13px] font-semibold text-white shadow-[0_16px_28px_rgba(124,58,237,0.24)] transition hover:from-violet-400 hover:to-violet-600">
      <Save size={14} />
      Save Changes
    </button>
  );
}

function SectionCard({
  title,
  sub,
  children,
}: {
  title: string;
  sub: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-[18px] border border-[#1b2742] bg-[#0b1020] shadow-[0_20px_55px_rgba(0,0,0,0.28)]">
      <div className="flex flex-col gap-3 border-b border-[#1b2742] bg-[#0d1427] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-white">{title}</h2>
          <p className="mt-1 text-[12px] text-slate-500">{sub}</p>
        </div>
        <SaveButton />
      </div>

      <div className="p-5">{children}</div>
    </section>
  );
}

export default function AdminSettings() {
  const [active, setActive] = useState<SectionId>("general");

  return (
    <div className="mx-auto w-full max-w-[1220px] space-y-5">
      <div className="grid items-start gap-5 lg:grid-cols-[270px_minmax(0,1fr)]">
        <aside className="rounded-[18px] border border-[#1b2742] bg-[#0b1020] p-2 shadow-[0_18px_45px_rgba(0,0,0,0.22)]">
          {sections.map((s) => {
            const Icon = s.icon;
            const isActive = active === s.id;

            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActive(s.id)}
                className={`group mb-1 flex w-full items-center gap-3 rounded-[13px] border px-3 py-3 text-left transition ${
                  isActive
                    ? "border-violet-500/25 bg-violet-500/15 text-white"
                    : "border-transparent text-slate-400 hover:bg-[#111a30] hover:text-white"
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border ${
                    isActive
                      ? "border-violet-400/20 bg-violet-500/15 text-violet-200"
                      : "border-white/10 bg-white/[0.03] text-slate-400"
                  }`}
                >
                  <Icon size={16} />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold">{s.label}</span>
                  <span className="mt-0.5 block text-[11px] text-slate-500">{s.desc}</span>
                </span>

                <ChevronRight
                  size={15}
                  className={`transition ${isActive ? "text-violet-300" : "text-slate-700"}`}
                />
              </button>
            );
          })}
        </aside>

        <div>
          {active === "general" && (
            <SectionCard title="General Settings" sub="Basic platform identity and regional setup.">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Platform Name" defaultValue="Campus Resource" />
                <Field label="Platform URL" defaultValue="https://campusresource.edu.ng" />
                <Field label="Support Email" defaultValue="support@campusresource.edu.ng" type="email" />
                <Field label="Default Language" defaultValue="English (Nigeria)" />
                <SelectField label="Timezone">
                  <option>Africa/Lagos (WAT, UTC+1)</option>
                  <option>UTC</option>
                </SelectField>
              </div>
            </SectionCard>
          )}

          {active === "notifications" && (
            <SectionCard title="Notification Settings" sub="Choose which platform activities should alert admins.">
              <div className="grid gap-3">
                <ToggleRow label="New Submission Alert" sub="Notify when a user submits a new resource." />
                <ToggleRow label="Flagged Content Alert" sub="Notify when content is flagged for review." />
                <ToggleRow label="New User Registration" sub="Notify on each new user signup." defaultChecked={false} />
                <ToggleRow label="Payment Received" sub="Notify when a subscription payment is processed." />
                <ToggleRow label="System Health Alerts" sub="Notify on service degradation or failures." />
                <ToggleRow label="Weekly Summary Email" sub="Receive a weekly digest of platform activity." />
              </div>
            </SectionCard>
          )}

          {active === "security" && (
            <SectionCard title="Security Settings" sub="Manage access control, sessions, and authentication rules.">
              <div className="grid gap-3">
                <ToggleRow label="Two-Factor Authentication for Admins" sub="Require 2FA for all admin accounts." />
                <ToggleRow label="Force 2FA for Premium Users" sub="Require 2FA for premium subscribers." defaultChecked={false} />
                <ToggleRow label="Session Timeout" sub="Auto-logout after 30 minutes of inactivity." />
                <ToggleRow label="IP Allowlist for Admin Panel" sub="Restrict admin access to specific IP ranges." defaultChecked={false} />
                <ToggleRow label="Audit Logging" sub="Log all admin actions to audit trail." />

                <div className="mt-2 grid gap-4 md:grid-cols-2">
                  <Field label="Max Login Attempts" defaultValue="5" type="number" sub="Lock account after this many failed attempts." />
                  <Field label="Password Minimum Length" defaultValue="8" type="number" />
                </div>
              </div>
            </SectionCard>
          )}

          {active === "email" && (
            <SectionCard title="Email Settings" sub="Configure transactional and notification email delivery.">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="SMTP Host" defaultValue="smtp.mailgun.org" />
                <Field label="SMTP Port" defaultValue="587" type="number" />
                <Field label="SMTP Username" defaultValue="postmaster@campusresource.edu.ng" />
                <Field label="SMTP Password" defaultValue="••••••••••••••" type="password" />
                <Field label="From Name" defaultValue="Campus Resource" />
                <Field label="From Address" defaultValue="noreply@campusresource.edu.ng" type="email" />
              </div>

              <button className="mt-5 inline-flex h-10 items-center justify-center rounded-[11px] border border-[#202b46] bg-[#080d1d] px-4 text-[13px] font-semibold text-slate-200 transition hover:border-violet-500/40 hover:bg-violet-500/10">
                Send Test Email
              </button>
            </SectionCard>
          )}

          {active === "storage" && (
            <SectionCard title="Storage Settings" sub="Manage file limits, quota, scanning, and supported uploads.">
              <div className="mb-5 rounded-[15px] border border-[#202b46] bg-[#080d1d] p-4">
                <div className="mb-2 flex items-center justify-between text-[13px] text-slate-100">
                  <span>Storage Used</span>
                  <span className="font-mono">680 GB / 1 TB</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-900">
                  <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-violet-500 to-cyan-400" />
                </div>
                <p className="mt-2 text-[11px] text-slate-500">68% used · 320 GB remaining</p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Max File Size (MB)" defaultValue="50" type="number" />
                <Field label="Max Storage Per User (MB)" defaultValue="500" type="number" />
              </div>

              <div className="mt-5 grid gap-3">
                <ToggleRow label="Auto-compress Images" sub="Compress uploaded images to save space." />
                <ToggleRow label="Virus Scanning" sub="Scan uploaded files for malware." />
              </div>

              <div className="mt-5">
                <p className="mb-2 text-[12px] font-semibold text-slate-200">Allowed File Types</p>
                <div className="flex flex-wrap gap-2">
                  {["PDF", "DOCX", "PPTX", "ZIP", "MP4", "PNG", "JPG"].map((t) => (
                    <span
                      key={t}
                      className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-slate-300"
                    >
                      {t}
                    </span>
                  ))}
                  <button className="rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-[11px] font-semibold text-violet-200">
                    + Add type
                  </button>
                </div>
              </div>
            </SectionCard>
          )}

          {active === "appearance" && (
            <SectionCard title="Appearance" sub="Customize the admin panel and student portal branding.">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Platform Logo URL" defaultValue="/logo.svg" />
                <Field label="Favicon URL" defaultValue="/favicon.ico" />
                <SelectField label="Default Theme">
                  <option>Dark Default</option>
                  <option>Light</option>
                  <option>System</option>
                </SelectField>
              </div>

              <div className="mt-5 grid gap-3">
                <ToggleRow label="Allow Users to Switch Theme" sub="Let students choose light or dark mode." />
                <ToggleRow label="Show Platform Version" sub="Display version number in sidebar footer." defaultChecked={false} />
              </div>
            </SectionCard>
          )}

          {active === "api" && (
            <SectionCard title="API Keys" sub="Manage external service keys and integration secrets.">
              <div className="grid gap-3">
                {[
                  ["OpenAI API Key", "Used for AI Writing Assistant and Smart Summarizer", "sk-••••••••••••••••••••••4a2f"],
                  ["Paystack Secret Key", "Used for subscription payments", "sk_live_••••••••••••••••••2c9d"],
                  ["Mailgun API Key", "Used for transactional emails", "key-••••••••••••••••••••••7b1e"],
                  ["Cloudinary API Key", "Used for image storage and transformation", "••••••••••••••••3f8a"],
                ].map(([name, sub, masked]) => (
                  <div
                    key={name}
                    className="rounded-[15px] border border-[#202b46] bg-[#080d1d] p-4"
                  >
                    <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-[13px] font-semibold text-slate-100">{name}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">{sub}</p>
                      </div>

                      <div className="flex gap-2">
                        <button className="flex h-8 w-8 items-center justify-center rounded-[9px] border border-[#202b46] text-slate-400 hover:text-white">
                          <Copy size={13} />
                        </button>
                        <button className="flex h-8 w-8 items-center justify-center rounded-[9px] border border-[#202b46] text-slate-400 hover:text-white">
                          <RefreshCw size={13} />
                        </button>
                      </div>
                    </div>

                    <div className="rounded-[10px] border border-[#202b46] bg-slate-950/50 px-3 py-2 font-mono text-[12px] text-slate-500">
                      {masked}
                    </div>
                  </div>
                ))}
              </div>

              <button className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-[11px] bg-gradient-to-br from-violet-500 to-violet-700 px-4 text-[13px] font-semibold text-white">
                <Key size={14} />
                Add New Key
              </button>
            </SectionCard>
          )}
        </div>
      </div>
    </div>
  );
}