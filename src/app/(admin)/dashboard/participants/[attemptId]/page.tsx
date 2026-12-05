"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Badge from "@/components/ui/badge";
import RemedialLinkModal from "@/components/dashboard/remedial-link-modal";
import type { ParticipantAttempt } from "@/components/dashboard/participant-table";

export default function ParticipantDetailPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const [attempt, setAttempt] = useState<ParticipantAttempt | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let active = true;
    fetch("/api/admin/participants", { cache: "no-store" }).then(async (response) => {
      const body = await response.json() as { attempts?: ParticipantAttempt[]; error?: string };
      if (!response.ok) throw new Error(body.error ?? "Gagal memuat data percobaan.");
      const matched = (body.attempts ?? []).find((item) => item.attempt_id === attemptId);
      if (!matched) throw new Error("Percobaan tidak ditemukan.");
      if (active) setAttempt(matched);
    }).catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Gagal memuat detail peserta."); });
    return () => { active = false; };
  }, [attemptId]);
  return <div>
    <Link href="/dashboard/participants" className="text-sm font-bold text-emerald-800 hover:underline">← Daftar peserta</Link>
    {error && <p className="status-box status-error mt-5" role="alert">{error}</p>}
    {!attempt && !error && <p className="muted mt-5" role="status">Memuat detail percobaan…</p>}
    {attempt && <>
      <header className="mb-6 mt-5 flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Detail percobaan #{attempt.attempt_number}</p><h1 className="page-title">{attempt.full_name}</h1><p className="page-lead">Informasi peserta dan status ujian yang tercatat di server.</p></div>
        {attempt.status_result === "GAGAL" && <button className="btn" onClick={() => setOpen(true)}>Buat tautan remidi</button>}
      </header>
      <section className="panel panel-pad">
        <h2 className="text-lg font-bold">Data peserta</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[["Nama lengkap", attempt.full_name], ["NIK", attempt.nik], ["Email", attempt.email], ["Telepon", attempt.phone], ["ID peserta", attempt.participant_id], ["ID percobaan", attempt.attempt_id], ["Percobaan ke", String(attempt.attempt_number)], ["Dimulai", new Date(attempt.started_at).toLocaleString("id-ID")], ["Selesai", attempt.completed_at ? new Date(attempt.completed_at).toLocaleString("id-ID") : "Belum selesai"], ["Status ujian", attempt.attempt_status], ["Status hasil", attempt.status_result ?? "Belum tersedia"], ["Skor akhir", attempt.final_score === null ? "Belum tersedia" : Number(attempt.final_score).toLocaleString("id-ID")], ["Status analisis", attempt.ai_analysis_status ?? "Belum tersedia"], ["PDF", attempt.pdf_storage_key ? "Tersedia" : "Belum tersedia"]].map(([label, value]) => <div key={label}><dt className="text-xs font-bold uppercase text-slate-500">{label}</dt><dd className="mt-1 break-all font-medium">{value}</dd></div>)}
        </dl>
        <div className="mt-6 flex flex-wrap items-center gap-2"><Badge>{attempt.attempt_status}</Badge>{attempt.status_result && <Badge tone={attempt.status_result === "LULUS" ? "green" : attempt.status_result === "GAGAL" ? "red" : "neutral"}>{attempt.status_result}</Badge>}
          {attempt.pdf_storage_key && <a className="btn btn-secondary min-h-9 px-3 py-1 text-xs" href={`/api/results/${encodeURIComponent(attempt.attempt_id)}/download-pdf`}>Unduh PDF</a>}</div>
      </section>
      {open && <RemedialLinkModal open={open} onClose={() => setOpen(false)} attemptId={attempt.attempt_id} participantName={attempt.full_name} />}
    </>}
  </div>;
}
