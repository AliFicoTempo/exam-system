"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Badge from "@/components/ui/badge";
import RemedialLinkModal from "@/components/dashboard/remedial-link-modal";
import ResultSummaryCard from "@/components/reports/result-summary-card";
import AiNarrativePanel from "@/components/reports/ai-narrative-panel";
import CategoryRadarChart from "@/components/charts/category-radar-chart";
import SubcategoryBarChart from "@/components/charts/subcategory-bar-chart";
import DiscQuadrantChart from "@/components/charts/disc-quadrant-chart";

type ScoreItem = {
  categoryId?: string;
  subcategoryId?: string;
  name: string;
  score: number;
};

type ResultDetails = {
  resultId: string;
  participant: { participantId: string; fullName: string };
  attemptNumber: number;
  completedAt: string | null;
  finalScore: number | null;
  statusResult: string | null;
  aiAnalysis: Record<string, unknown> | null;
  aiAnalysisStatus: string;
  pdfAvailable: boolean;
  categories: ScoreItem[];
  subcategories: ScoreItem[];
  disc: { dPercent: number; iPercent: number; sPercent: number; cPercent: number } | null;
};

type AttemptDetails = {
  participant_id: string;
  full_name: string;
  nik: string;
  phone: string;
  email: string;
  attempt_id: string;
  attempt_number: number;
  attempt_status: string;
  started_at: string;
  completed_at: string | null;
  result_id: string | null;
  scoring_status: string | null;
  final_score: string | number | null;
  status_result: string | null;
  pdf_storage_key: string | null;
  ai_analysis_status: string | null;
};

type DetailsResponse = { attempt: AttemptDetails; result: ResultDetails | null; error?: string };

function attemptStatusLabel(status: string) {
  return status === "IN_PROGRESS" ? "PROSES PENILAIAN" : status;
}

export default function ParticipantDetailPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const [details, setDetails] = useState<DetailsResponse | null>(null);
  const [error, setError] = useState("");
  const [pdfError, setPdfError] = useState("");
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [open, setOpen] = useState(false);

  const refreshDetails = useCallback(async () => {
    const response = await fetch(
      `/api/admin/participants/${encodeURIComponent(attemptId)}`,
      { cache: "no-store" },
    );
    const body = await response.json() as DetailsResponse;
    if (!response.ok) throw new Error(body.error ?? "Gagal memuat detail percobaan.");
    setDetails(body);
  }, [attemptId]);

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/participants/${encodeURIComponent(attemptId)}`, { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json() as DetailsResponse;
        if (!response.ok) throw new Error(body.error ?? "Gagal memuat detail percobaan.");
        if (active) setDetails(body);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Gagal memuat detail peserta.");
      });
    return () => { active = false; };
  }, [attemptId]);

  async function generatePdf() {
    setGeneratingPdf(true);
    setPdfError("");
    try {
      const response = await fetch(
        `/api/admin/participants/${encodeURIComponent(attemptId)}/report`,
        { method: "POST" },
      );
      const body = await response.json() as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "PDF tidak dapat dibuat.");
      await refreshDetails();
    } catch (cause) {
      setPdfError(cause instanceof Error ? cause.message : "PDF tidak dapat dibuat.");
    } finally {
      setGeneratingPdf(false);
    }
  }

  const attempt = details?.attempt;
  const result = details?.result;

  return <div>
    <Link href="/dashboard/participants" className="text-sm font-bold text-emerald-800 hover:underline">← Daftar peserta</Link>
    {error && <p className="status-box status-error mt-5" role="alert">{error}</p>}
    {!details && !error && <p className="muted mt-5" role="status">Memuat detail percobaan…</p>}
    {attempt && <>
      <header className="mb-6 mt-5 flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow">Detail percobaan #{attempt.attempt_number}</p><h1 className="page-title">{attempt.full_name}</h1><p className="page-lead">Informasi peserta dan rincian hasil asesmen.</p></div>
        <div className="flex flex-wrap gap-2">
          {attempt.status_result === "GAGAL" && <button className="btn" onClick={() => setOpen(true)}>Buat tautan remidi</button>}
          {result && <>
            {attempt.pdf_storage_key?.startsWith("reports/") && <a className="btn btn-secondary" href={`/api/results/${encodeURIComponent(attempt.attempt_id)}/download-pdf`}>Unduh PDF</a>}
            <button className="btn btn-secondary" onClick={() => void generatePdf()} disabled={generatingPdf}>
              {generatingPdf ? "Membuat PDF…" : attempt.pdf_storage_key ? "Buat ulang PDF" : "Buat / coba kembali PDF"}
            </button>
          </>}
        </div>
      </header>
      <section className="panel panel-pad">
        <h2 className="text-lg font-bold">Data peserta</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Nama lengkap", attempt.full_name],
            ["NIK", attempt.nik],
            ["Email", attempt.email],
            ["Telepon", attempt.phone],
            ["ID peserta", attempt.participant_id],
            ["ID percobaan", attempt.attempt_id],
            ["Percobaan ke", String(attempt.attempt_number)],
            ["Dimulai", new Date(attempt.started_at).toLocaleString("id-ID")],
            ["Selesai", attempt.completed_at ? new Date(attempt.completed_at).toLocaleString("id-ID") : "Belum selesai"],
            ["Status ujian", attemptStatusLabel(attempt.attempt_status)],
            ["Status hasil", attempt.status_result ?? "Belum tersedia"],
            ["Skor akhir", attempt.final_score === null ? "Belum tersedia" : Number(attempt.final_score).toLocaleString("id-ID")],
            ["Status analisis", attempt.ai_analysis_status ?? "Belum tersedia"],
            ["PDF", attempt.pdf_storage_key?.startsWith("reports/") ? "Tersedia di Tigris" : attempt.pdf_storage_key ? "Perlu dibuat ulang ke Tigris" : "Belum tersedia"],
          ].map(([label, value]) => <div key={label}><dt className="text-xs font-bold uppercase text-slate-500">{label}</dt><dd className="mt-1 break-all font-medium">{value}</dd></div>)}
        </dl>
        <div className="mt-6 flex flex-wrap items-center gap-2"><Badge>{attemptStatusLabel(attempt.attempt_status)}</Badge>{attempt.status_result && <Badge tone={attempt.status_result === "LULUS" ? "green" : attempt.status_result === "GAGAL" ? "red" : "neutral"}>{attempt.status_result}</Badge>}</div>
        {pdfError && <p className="status-box status-error mt-4" role="alert">{pdfError}</p>}
      </section>

      {result ? <>
        <div className="mt-5">
          <ResultSummaryCard
            name={result.participant.fullName}
            attemptNumber={result.attemptNumber}
            completedAt={result.completedAt}
            finalScore={result.finalScore}
            statusResult={result.statusResult}
          />
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <section className="panel panel-pad"><h2 className="text-lg font-bold">Profil kompetensi</h2><p className="muted mt-1 text-sm">Perbandingan skor kategori dari asesmen.</p><CategoryRadarChart data={result.categories} /></section>
          <section className="panel panel-pad"><h2 className="text-lg font-bold">Profil DISC</h2><p className="muted mt-1 text-sm">Ringkasan kecenderungan D, I, S, dan C.</p><DiscQuadrantChart data={result.disc} /></section>
          <section className="panel panel-pad lg:col-span-2"><h2 className="text-lg font-bold">Rincian subkategori</h2><p className="muted mt-1 text-sm">Skor setiap subkategori yang tersedia.</p><SubcategoryBarChart data={result.subcategories} /></section>
          <div className="lg:col-span-2"><AiNarrativePanel analysis={result.aiAnalysis} status={result.aiAnalysisStatus} /></div>
        </div>
      </> : <p className="status-box mt-5" role="status">Hasil skor belum tersedia atau ujian belum selesai diproses.</p>}

      {open && <RemedialLinkModal open={open} onClose={() => setOpen(false)} attemptId={attempt.attempt_id} participantName={attempt.full_name} />}
    </>}
  </div>;
}
