import {
  Bell,
  CreditCard,
  GraduationCap,
  HardDrive,
  Lock,
  UserRound,
  Palette,
  ReceiptText,
  CircleHelp,
  ShieldCheck,
} from "lucide-react";
import { requireStudentUser } from "@/lib/auth/current-user";
import { getEntitledSubscription } from "@/lib/subscription";
import { StudentLogoutRow } from "../_components/student-logout-row";
import { SettingsScreen, SettingsRow } from "./_components/settings-screen";
import type { ReactNode } from "react";
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="!mb-7">
      <h2 className="mb-2 px-4 text-xs font-semibold uppercase tracking-widest text-[var(--student-text-muted)]">
        {title}
      </h2>
      <div className="divide-y divide-[var(--student-border)] overflow-hidden rounded-[26px] border border-[var(--student-border)] bg-[var(--student-surface)] [&_a]:min-h-[66px] [&_a]:px-5 [&_a>span]:text-lg [&_a>span]:font-extrabold">
        {children}
      </div>
    </section>
  );
}
export default async function SettingsPage() {
  const user = await requireStudentUser();
  const subscription = await getEntitledSubscription(user.id);
  const plan =
    subscription?.plan.tier === "PREMIUM"
      ? "Pro"
      : subscription?.plan.tier === "PRO"
        ? "Plus"
        : "Free";
  return (
    <SettingsScreen title="Settings" back="/student/home">
      <Group title="Account">
        <SettingsRow
          href="/student/profile/edit"
          icon={<UserRound size={23} />}
        >
          Edit profile
        </SettingsRow>
        <SettingsRow
          href="/student/settings/university"
          icon={<GraduationCap size={23} />}
        >
          University
        </SettingsRow>
        <SettingsRow href="/student/settings/privacy" icon={<Lock size={23} />}>
          Privacy
        </SettingsRow>
        <SettingsRow
          href="/student/settings/security"
          icon={<ShieldCheck size={23} />}
        >
          Security
        </SettingsRow>
      </Group>
      <Group title="Preferences">
        <SettingsRow
          href="/student/settings/appearance"
          icon={<Palette size={23} />}
        >
          Appearance
        </SettingsRow>
        <SettingsRow
          href="/student/settings/notifications"
          icon={<Bell size={23} />}
        >
          Notifications
        </SettingsRow>
      </Group>
      <Group title="Data">
        <SettingsRow
          href="/student/settings/storage"
          icon={<HardDrive size={23} />}
        >
          Storage and data
        </SettingsRow>
      </Group>
      <Group title="Billing">
        <SettingsRow
          href="/student/settings/subscription"
          icon={<CreditCard size={23} />}
          detail={
            <small className="rounded-full bg-[var(--student-accent-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--student-accent)]">
              {plan}
            </small>
          }
        >
          Subscription
        </SettingsRow>
        <SettingsRow
          href="/student/settings/billing"
          icon={<ReceiptText size={23} />}
        >
          Billing
        </SettingsRow>
      </Group>
      <Group title="Support">
        <SettingsRow
          href="/student/settings/help"
          icon={<CircleHelp size={23} />}
        >
          Help
        </SettingsRow>
      </Group>
      <div className="overflow-hidden rounded-[26px] border border-[var(--student-border)]">
        <StudentLogoutRow />
      </div>
    </SettingsScreen>
  );
}
