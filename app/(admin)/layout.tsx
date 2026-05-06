import {
  AdminNotificationsPanel,
  AdminNotificationsProvider,
} from "./admin/_components/admin-notifications";
import { AdminShell } from "./admin/_components/AdminShell";
import { requireAdminUser } from "@/lib/auth/current-user";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdminUser();
  const session = {
    name: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
    email: user.email,
    role: user.role.toLowerCase(),
  };

  return (
    <AdminNotificationsProvider>
      <AdminNotificationsPanel />
      <div className="font-admin">
        <AdminShell user={session}>{children}</AdminShell>
      </div>
    </AdminNotificationsProvider>
  );
}
