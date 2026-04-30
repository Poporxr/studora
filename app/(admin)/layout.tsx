import { redirect } from "next/navigation";
import {
  AdminNotificationsPanel,
  AdminNotificationsProvider,
} from "./admin/_components/admin-notifications";
import { AdminShell } from "./admin/_components/AdminShell";

async function getAdminSession() {
  // TODO: swap with real session/auth check
  return { name: "Admin", email: "admin@campus.edu", role: "admin" };
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();

  if (!session || session.role !== "admin") {
    redirect("/login?reason=unauthorized");
  }

  return (
    <AdminNotificationsProvider>
      <AdminNotificationsPanel />
      <AdminShell user={session}>{children}</AdminShell>
    </AdminNotificationsProvider>
  );
}
