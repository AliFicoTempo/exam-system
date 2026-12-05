import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminSessionCookie, readAdminSessionValue } from "@/lib/security/admin-session";
import AdminSidebar from "@/components/dashboard/admin-sidebar";

export default async function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const cookieStore = await cookies();
  const session = readAdminSessionValue(cookieStore.get(adminSessionCookie.name)?.value);
  if (!session) redirect("/admin");
  return <div className="admin-layout">
    <AdminSidebar />
    <div className="admin-main">
      <header className="admin-topbar"><div><p className="text-xs font-bold uppercase tracking-widest text-emerald-800">Ruang kerja</p><p className="mt-1 text-sm font-bold">Administrasi asesmen</p></div><span className="badge badge-green">Sesi administrator aktif</span></header>
      <div className="admin-content">{children}</div>
    </div>
  </div>;
}
