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
    <div className="admin-shell">
      <AdminSidebar />
      <div className="admin-main">
        <AdminTopbar user={session} />
        <main className="admin-content">{children}</main>
      </div>
    </div>
  );
}
