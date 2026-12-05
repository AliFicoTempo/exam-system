"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import StatsOverview from "@/components/dashboard/stats-overview";
import ParticipantTable, { type ParticipantAttempt } from "@/components/dashboard/participant-table";

type Question = { question_id: string; type_id: string; content_status: string; created_at?: string };
export default function DashboardPage() {
  const [attempts, setAttempts] = useState<ParticipantAttempt[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    Promise.all(["/api/admin/participants", "/api/admin/questions"].map(async (url) => {
      try {
        const response = await fetch(url, { cache: "no-store" });
        const body = await response.json() as { attempts?: ParticipantAttempt[]; questions?: Question[]; error?: string };
        if (!response.ok) throw new Error(body.error ?? `Gagal memuat ${url}.`);
        return { url, body };
      } catch (error) { return { url, error: error instanceof Error ? error.message : "Gagal memuat data." }; }
    })).then((results) => {
      if (!active) return;
      const failures: string[] = [];
      for (const result of results) {
        if ("error" in result) failures.push(result.error ?? "Gagal memuat data.");
        else if (result.url.endsWith("participants")) setAttempts(result.body.attempts ?? []);
        else setQuestions(result.body.questions ?? []);
      }
      setErrors(failures);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return <div>
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Ringkasan</p><h1 className="page-title">Selamat datang, Admin</h1><p className="page-lead">Pantau data asesmen langsung dari server dan kelola konten ujian.</p></div><Link href="/dashboard/questions/new" className="btn">+ Tambah soal</Link></header>
    {errors.map((error) => <p className="status-box status-error mb-3" role="alert" key={error}>{error}</p>)}
    {loading && <p className="muted mb-4" role="status">Memuat ringkasan…</p>}
    <StatsOverview attempts={attempts} questionCount={questions.length} />
    <section className="mt-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Percobaan terbaru</h2><p className="muted mt-1 text-sm">Data peserta terbaru yang dikembalikan server.</p></div><Link className="text-sm font-bold text-emerald-800 underline" href="/dashboard/participants">Semua peserta →</Link></div>
      {attempts.length ? <ParticipantTable attempts={attempts.slice(0, 8)} /> : !loading && <div className="panel panel-pad text-sm text-slate-500">Belum ada data percobaan untuk ditampilkan.</div>}
    </section>
  </div>;
}
