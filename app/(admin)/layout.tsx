import { redirect } from "next/navigation";
import { AdminSidebar } from "./admin/_components/AdminSidebar";
import { AdminTopbar } from "./admin/_components/AdminTopbar";

// Replace this with your actual auth logic
// e.g. getServerSession, auth(), clerk auth, etc.
async function getAdminSession() {
  // TODO: swap with your real session/auth check
  // Example with next-auth:
  // const session = await getServerSession(authOptions);
  // return session?.user?.role === "admin" ? session : null;

  // Example with a cookie/JWT:
  // const token = cookies().get("token")?.value;
  // const user = verifyToken(token);
  // return user?.role === "admin" ? user : null;

  // Returning a mock for now — replace with real logic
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
    <div className="relative flex min-h-screen bg-[#0b1220] p-0 font-sans text-slate-200 before:pointer-events-none before:absolute before:inset-0 before:bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.12),transparent_24%),radial-gradient(circle_at_84%_18%,rgba(59,130,246,0.08),transparent_24%)] lg:p-3">
      <AdminSidebar />
      <div className="relative z-[1] flex min-w-0 flex-1 flex-col overflow-hidden border border-[#233247] bg-[rgba(15,23,42,0.92)] shadow-[0_0_0_1px_rgba(255,255,255,0.03),0_28px_72px_rgba(0,0,0,0.28)] backdrop-blur-2xl lg:rounded-r-[24px] lg:border-l-0">
        <AdminTopbar user={session} />
        <main className="relative isolate flex-1 overflow-y-auto px-4 pb-8 pt-5 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-[#334155] before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.08),transparent_24%),radial-gradient(circle_at_84%_18%,rgba(79,70,229,0.05),transparent_22%)] sm:px-5 lg:px-4">
          {children}
        </main>
      </div>
    </div>
  );
}
