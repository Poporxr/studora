"use client";
import "@/app/(admin)/admin.css";
import {
  Save,
  Globe,
  Bell,
  Shield,
  Mail,
  Database,
  Palette,
  Key,
} from "lucide-react";
import { useState } from "react";

const sections = [
  { id: "general", label: "General", icon: Globe },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: Shield },
  { id: "email", label: "Email", icon: Mail },
  { id: "storage", label: "Storage", icon: Database },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "api", label: "API Keys", icon: Key },
];

function Toggle({ defaultChecked = true }: { defaultChecked?: boolean }) {
  const [on, setOn] = useState(defaultChecked);
  return (
    <button
      onClick={() => setOn((v) => !v)}
      style={{
        width: 40,
        height: 22,
        borderRadius: 99,
        background: on ? "var(--white)" : "var(--gray-700)",
        border: "none",
        cursor: "pointer",
        position: "relative",
        transition: "background 0.2s",
        flexShrink: 0,
      }}
    >
      <span
        style={{
          position: "absolute",
          top: 3,
          left: on ? 21 : 3,
          width: 16,
          height: 16,
          borderRadius: "50%",
          background: on ? "var(--black)" : "var(--gray-500)",
          transition: "left 0.2s",
        }}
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
    <div style={{ marginBottom: 18 }}>
      <label
        style={{
          display: "block",
          fontSize: 13,
          fontWeight: 500,
          marginBottom: 4,
        }}
      >
        {label}
      </label>
      {sub && (
        <p
          style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 8 }}
        >
          {sub}
        </p>
      )}
      <input
        type={type}
        defaultValue={defaultValue}
        style={{
          width: "100%",
          padding: "8px 12px",
          background: "var(--bg-card)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-md)",
          color: "var(--text-primary)",
          fontSize: 13,
          fontFamily: "var(--font-display)",
          outline: "none",
          transition: "border-color 0.15s",
        }}
        onFocus={(e) => (e.target.style.borderColor = "var(--border-strong)")}
        onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
      />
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
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 16,
        gap: 20,
      }}
    >
      <div>
        <div style={{ fontSize: 13, fontWeight: 500 }}>{label}</div>
        {sub && (
          <div
            style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}
          >
            {sub}
          </div>
        )}
      </div>
      <Toggle defaultChecked={defaultChecked} />
    </div>
  );
}

export default function AdminSettings() {
  const [active, setActive] = useState("general");

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">
            Configure platform behaviour, integrations, and preferences.
          </p>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "200px 1fr",
          gap: 20,
          alignItems: "start",
        }}
      >
        {/* Sidebar nav */}
        <div className="card" style={{ padding: "10px 10px" }}>
          {sections.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.id}
                onClick={() => setActive(s.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: "var(--radius-sm)",
                  border:
                    active === s.id
                      ? "1px solid var(--border-strong)"
                      : "1px solid transparent",
                  background:
                    active === s.id ? "var(--bg-hover)" : "transparent",
                  color:
                    active === s.id ? "var(--white)" : "var(--text-secondary)",
                  fontSize: 13,
                  cursor: "pointer",
                  fontFamily: "var(--font-display)",
                  textAlign: "left",
                  marginBottom: 2,
                  transition: "all 0.12s",
                }}
              >
                <Icon size={14} style={{ flexShrink: 0 }} />
                {s.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="card">
          {active === "general" && (
            <>
              <div className="card-header">
                <div>
                  <div className="card-title">General Settings</div>
                  <div className="card-sub">Basic platform configuration</div>
                </div>
              </div>
              <div className="card-body">
                <Field label="Platform Name" defaultValue="Campus Resource" />
                <Field
                  label="Platform URL"
                  defaultValue="https://campusresource.edu.ng"
                />
                <Field
                  label="Support Email"
                  defaultValue="support@campusresource.edu.ng"
                  type="email"
                />
                <Field
                  label="Default Language"
                  defaultValue="English (Nigeria)"
                />
                <div style={{ marginBottom: 18 }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: 13,
                      fontWeight: 500,
                      marginBottom: 4,
                    }}
                  >
                    Timezone
                  </label>
                  <select
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      background: "var(--bg-card)",
                      border: "1px solid var(--border)",
                      borderRadius: "var(--radius-md)",
                      color: "var(--text-primary)",
                      fontSize: 13,
                      fontFamily: "var(--font-display)",
                      outline: "none",
                    }}
                  >
                    <option>Africa/Lagos (WAT, UTC+1)</option>
                    <option>UTC</option>
                  </select>
                </div>
                <button className="btn btn-primary">
                  <Save size={14} /> Save Changes
                </button>
              </div>
            </>
          )}

          {active === "notifications" && (
            <>
              <div className="card-header">
                <div>
                  <div className="card-title">Notification Settings</div>
                  <div className="card-sub">
                    Control what admins are notified about
                  </div>
                </div>
              </div>
              <div className="card-body">
                <ToggleRow
                  label="New Submission Alert"
                  sub="Notify when a user submits a new resource"
                />
                <ToggleRow
                  label="Flagged Content Alert"
                  sub="Notify when content is flagged for review"
                />
                <ToggleRow
                  label="New User Registration"
                  sub="Notify on each new user signup"
                  defaultChecked={false}
                />
                <ToggleRow
                  label="Payment Received"
                  sub="Notify when a subscription payment is processed"
                />
                <ToggleRow
                  label="System Health Alerts"
                  sub="Notify on service degradation or failures"
                />
                <ToggleRow
                  label="Weekly Summary Email"
                  sub="Receive a weekly digest of platform activity"
                />
                <button className="btn btn-primary">
                  <Save size={14} /> Save Changes
                </button>
              </div>
            </>
          )}

          {active === "security" && (
            <>
              <div className="card-header">
                <div>
                  <div className="card-title">Security Settings</div>
                  <div className="card-sub">
                    Access control and authentication options
                  </div>
                </div>
              </div>
              <div className="card-body">
                <ToggleRow
                  label="Two-Factor Authentication (Admin)"
                  sub="Require 2FA for all admin accounts"
                />
                <ToggleRow
                  label="Force 2FA for Premium Users"
                  sub="Require 2FA for premium subscribers"
                  defaultChecked={false}
                />
                <ToggleRow
                  label="Session Timeout"
                  sub="Auto-logout after 30 minutes of inactivity"
                />
                <ToggleRow
                  label="IP Allowlist for Admin Panel"
                  sub="Restrict admin access to specific IP ranges"
                  defaultChecked={false}
                />
                <ToggleRow
                  label="Audit Logging"
                  sub="Log all admin actions to audit trail"
                />
                <div style={{ marginTop: 8 }}>
                  <Field
                    label="Max Login Attempts"
                    defaultValue="5"
                    type="number"
                    sub="Lock account after this many failed attempts"
                  />
                  <Field
                    label="Password Minimum Length"
                    defaultValue="8"
                    type="number"
                  />
                </div>
                <button className="btn btn-primary">
                  <Save size={14} /> Save Changes
                </button>
              </div>
            </>
          )}

          {active === "email" && (
            <>
              <div className="card-header">
                <div>
                  <div className="card-title">Email Settings</div>
                  <div className="card-sub">
                    SMTP configuration for outbound email
                  </div>
                </div>
              </div>
              <div className="card-body">
                <Field label="SMTP Host" defaultValue="smtp.mailgun.org" />
                <Field label="SMTP Port" defaultValue="587" type="number" />
                <Field
                  label="SMTP Username"
                  defaultValue="postmaster@campusresource.edu.ng"
                />
                <Field
                  label="SMTP Password"
                  defaultValue="••••••••••••••"
                  type="password"
                />
                <Field label="From Name" defaultValue="Campus Resource" />
                <Field
                  label="From Address"
                  defaultValue="noreply@campusresource.edu.ng"
                  type="email"
                />
                <div style={{ display: "flex", gap: 10 }}>
                  <button className="btn btn-secondary">Send Test Email</button>
                  <button className="btn btn-primary">
                    <Save size={14} /> Save Changes
                  </button>
                </div>
              </div>
            </>
          )}

          {active === "storage" && (
            <>
              <div className="card-header">
                <div>
                  <div className="card-title">Storage Settings</div>
                  <div className="card-sub">File storage and upload limits</div>
                </div>
              </div>
              <div className="card-body">
                <div
                  style={{
                    padding: "14px 16px",
                    background: "var(--bg-card)",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius-md)",
                    marginBottom: 18,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: 8,
                    }}
                  >
                    <span style={{ fontSize: 13 }}>Storage Used</span>
                    <span
                      style={{ fontSize: 13, fontFamily: "var(--font-mono)" }}
                    >
                      680 GB / 1 TB
                    </span>
                  </div>
                  <div
                    style={{
                      height: 6,
                      background: "var(--bg-elevated)",
                      borderRadius: 99,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: "68%",
                        background: "var(--gray-400)",
                        borderRadius: 99,
                      }}
                    />
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: "var(--text-muted)",
                      marginTop: 6,
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    68% used · 320 GB remaining
                  </div>
                </div>
                <Field
                  label="Max File Size (MB)"
                  defaultValue="50"
                  type="number"
                  sub="Maximum size for a single resource upload"
                />
                <Field
                  label="Max Storage Per User (MB)"
                  defaultValue="500"
                  type="number"
                  sub="Per-user upload quota"
                />
                <ToggleRow
                  label="Auto-compress Images"
                  sub="Compress uploaded images to save space"
                />
                <ToggleRow
                  label="Virus Scanning"
                  sub="Scan all uploaded files for malware"
                />
                <div style={{ marginBottom: 16 }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: 13,
                      fontWeight: 500,
                      marginBottom: 4,
                    }}
                  >
                    Allowed File Types
                  </label>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {["PDF", "DOCX", "PPTX", "ZIP", "MP4", "PNG", "JPG"].map(
                      (t) => (
                        <span
                          key={t}
                          className="badge badge-pending"
                          style={{ cursor: "pointer", fontSize: 11 }}
                        >
                          {t}
                        </span>
                      )
                    )}
                    <span
                      className="badge badge-inactive"
                      style={{ cursor: "pointer", fontSize: 11 }}
                    >
                      + Add type
                    </span>
                  </div>
                </div>
                <button className="btn btn-primary">
                  <Save size={14} /> Save Changes
                </button>
              </div>
            </>
          )}

          {active === "appearance" && (
            <>
              <div className="card-header">
                <div>
                  <div className="card-title">Appearance</div>
                  <div className="card-sub">
                    Customize the look of the admin panel and student portal
                  </div>
                </div>
              </div>
              <div className="card-body">
                <Field
                  label="Platform Logo URL"
                  defaultValue="/logo.svg"
                  sub="Displayed in the sidebar and emails"
                />
                <Field label="Favicon URL" defaultValue="/favicon.ico" />
                <div style={{ marginBottom: 18 }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: 13,
                      fontWeight: 500,
                      marginBottom: 4,
                    }}
                  >
                    Default Theme
                  </label>
                  <select
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      background: "var(--bg-card)",
                      border: "1px solid var(--border)",
                      borderRadius: "var(--radius-md)",
                      color: "var(--text-primary)",
                      fontSize: 13,
                      fontFamily: "var(--font-display)",
                      outline: "none",
                    }}
                  >
                    <option>Dark (Default)</option>
                    <option>Light</option>
                    <option>System</option>
                  </select>
                </div>
                <ToggleRow
                  label="Allow Users to Switch Theme"
                  sub="Let students choose light or dark mode"
                />
                <ToggleRow
                  label="Show Platform Version"
                  sub="Display version number in sidebar footer"
                  defaultChecked={false}
                />
                <button className="btn btn-primary">
                  <Save size={14} /> Save Changes
                </button>
              </div>
            </>
          )}

          {active === "api" && (
            <>
              <div className="card-header">
                <div>
                  <div className="card-title">API Keys</div>
                  <div className="card-sub">
                    Manage keys for external integrations
                  </div>
                </div>
              </div>
              <div className="card-body">
                {[
                  {
                    name: "OpenAI API Key",
                    sub: "Used for AI Writing Assistant and Smart Summarizer",
                    masked: "sk-••••••••••••••••••••••4a2f",
                  },
                  {
                    name: "Paystack Secret Key",
                    sub: "Used for processing subscription payments",
                    masked: "sk_live_••••••••••••••••••2c9d",
                  },
                  {
                    name: "Mailgun API Key",
                    sub: "Used for sending transactional emails",
                    masked: "key-••••••••••••••••••••••7b1e",
                  },
                  {
                    name: "Cloudinary API Key",
                    sub: "Used for image storage and transformation",
                    masked: "••••••••••••••••3f8a",
                  },
                ].map((k) => (
                  <div
                    key={k.name}
                    style={{
                      marginBottom: 18,
                      padding: "14px 16px",
                      background: "var(--bg-card)",
                      border: "1px solid var(--border)",
                      borderRadius: "var(--radius-md)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        marginBottom: 8,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>
                          {k.name}
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            color: "var(--text-muted)",
                            marginTop: 2,
                          }}
                        >
                          {k.sub}
                        </div>
                      </div>
                      <button
                        className="btn btn-secondary"
                        style={{ fontSize: 11 }}
                      >
                        Rotate
                      </button>
                    </div>
                    <div
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: 12,
                        color: "var(--text-muted)",
                        background: "var(--bg-elevated)",
                        padding: "7px 10px",
                        borderRadius: "var(--radius-sm)",
                        border: "1px solid var(--border)",
                      }}
                    >
                      {k.masked}
                    </div>
                  </div>
                ))}
                <button className="btn btn-primary">
                  <Key size={14} /> Add New Key
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
