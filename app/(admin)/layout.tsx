import { redirect } from "next/navigation";
import {
  AdminNotificationsPanel,
  AdminNotificationsProvider,
} from "./admin/_components/admin-notifications";
import { AdminSidebar } from "./admin/_components/AdminSidebar";
import { AdminTopbar } from "./admin/_components/AdminTopbar";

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
      <div className="flex h-screen w-screen overflow-hidden bg-[#060d1a] font-sans text-slate-200">
        <AdminNotificationsPanel />
        <AdminSidebar />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <AdminTopbar user={session} />
          <main className="no-scrollbar flex-1 overflow-y-auto overflow-x-hidden px-6 pb-10 pt-5">
            {children}
          </main>
        </div>
      </div>
    </AdminNotificationsProvider>
  );
}
