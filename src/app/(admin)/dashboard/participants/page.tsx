"use client";

import { useEffect, useState } from "react";
import ParticipantTable, { type ParticipantAttempt } from "@/components/dashboard/participant-table";

export default function ParticipantsPage() {
  const [attempts, setAttempts] = useState<ParticipantAttempt[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    fetch("/api/admin/participants", { cache: "no-store" }).then(async (response) => {
      const body = await response.json() as { attempts?: ParticipantAttempt[]; error?: string };
      if (!response.ok) throw new Error(body.error ?? "Gagal memuat data peserta.");
      if (active) setAttempts(body.attempts ?? []);
    }).catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Gagal memuat data peserta."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return <div>
    <header className="mb-7"><p className="eyebrow">Kelola asesmen</p><h1 className="page-title">Peserta & percobaan</h1><p className="page-lead">Cari peserta, tinjau status percobaan, dan terbitkan remidi hanya untuk hasil gagal.</p></header>
    {loading && <p className="muted mb-4" role="status">Memuat daftar peserta…</p>}
    {error && <p className="status-box status-error mb-4" role="alert">{error}</p>}
    {!loading && !error && <ParticipantTable attempts={attempts} />}
  </div>;
}
