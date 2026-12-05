"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const links = [
  { href: "/dashboard", icon: "⌂", label: "Ringkasan" },
  { href: "/dashboard/questions", icon: "▤", label: "Bank soal" },
  { href: "/dashboard/participants", icon: "♙", label: "Peserta" },
  { href: "/dashboard/pdf-templates", icon: "▧", label: "Template PDF" },
];
export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  async function logout() {
    setPending(true);
    try { await fetch("/api/auth/admin-logout", { method: "POST" }); }
    finally { router.replace("/admin"); router.refresh(); }
  }
  return <aside className="admin-sidebar">
    <Link href="/dashboard" className="brand-mark mb-6 justify-center sm:justify-start"><span className="brand-icon" aria-hidden="true">A</span><span className="brand-name">Admin panel</span></Link>
    <nav aria-label="Navigasi administrator" className="flex flex-col gap-1">
      {links.map((link) => <Link key={link.href} href={link.href} aria-current={pathname === link.href || (link.href !== "/dashboard" && pathname.startsWith(link.href)) ? "page" : undefined} title={link.label}><span aria-hidden="true">{link.icon}</span><span className="nav-label">{link.label}</span></Link>)}
    </nav>
    <button className="mt-auto rounded-lg px-3 py-3 text-left text-sm font-bold text-slate-600 hover:bg-red-50 hover:text-red-700" onClick={logout} disabled={pending} title="Keluar">⇥ <span className="nav-label">{pending ? "Keluar…" : "Keluar"}</span></button>
  </aside>;
}
