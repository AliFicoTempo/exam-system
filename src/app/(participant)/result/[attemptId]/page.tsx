"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import ResultSummaryCard from "@/components/reports/result-summary-card";
import AiNarrativePanel from "@/components/reports/ai-narrative-panel";
import CategoryRadarChart from "@/components/charts/category-radar-chart";
import SubcategoryBarChart from "@/components/charts/subcategory-bar-chart";
import DiscQuadrantChart from "@/components/charts/disc-quadrant-chart";
import { playUiSound } from "@/lib/ui-sounds";

type ScoreItem = { categoryId?: string; subcategoryId?: string; name: string; score: number };
type Result = {
  resultId: string; participant: { participantId: string; fullName: string }; attemptNumber: number;
  completedAt: string | null; finalScore: number | null; statusResult: string | null;
  aiAnalysis: Record<string, unknown> | null; aiAnalysisStatus: string; pdfAvailable: boolean;
  categories: ScoreItem[]; subcategories: ScoreItem[];
  disc: { dPercent: number; iPercent: number; sPercent: number; cPercent: number } | null;
};

export default function ResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const completedSoundPlayed = useRef(false);
  useEffect(() => {
    let active = true;
    let timer: number | undefined;
    let retries = 0;
    const maxNotReadyRetries = 20;
    async function refreshResult() {
      try {
        const response = await fetch(`/api/results/${encodeURIComponent(attemptId)}`, { cache: "no-store" });
        const responseText = await response.text();
        let body: (Result & { error?: string }) | null = null;
        if (responseText) {
          try {
            body = JSON.parse(responseText) as Result & { error?: string };
          } catch {
            if (response.ok) throw new Error("Server mengirim respons hasil yang tidak valid.");
          }
        }
        if (!response.ok) {
          if (response.status === 404 && retries < maxNotReadyRetries) {
            retries += 1;
            if (active) {
              setError("Hasil sedang disimpan. Sistem akan memeriksa kembali secara otomatis.");
              timer = window.setTimeout(refreshResult, 3000);
            }
            return;
          }
          throw new Error(body?.error ?? `Server gagal memuat hasil ujian (HTTP ${response.status}).`);
        }
        if (!body) throw new Error("Server mengirim respons hasil yang kosong.");
        if (active) {
          setResult(body);
          setError("");
          if (body.finalScore !== null && body.statusResult && !completedSoundPlayed.current) {
            completedSoundPlayed.current = true;
            playUiSound("completed");
          }
          const aiNeedsRetry = !["COMPLETED", "READY", "SUCCESS"].includes(body.aiAnalysisStatus?.toUpperCase());
          if ((!body.pdfAvailable || aiNeedsRetry) && retries < 15) {
            retries += 1;
            timer = window.setTimeout(refreshResult, 4000);
          }
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Gagal memuat hasil ujian.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void refreshResult();
    return () => { active = false; if (timer !== undefined) window.clearTimeout(timer); };
  }, [attemptId]);

  async function retryFinalization() {
    setRetrying(true);
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/exam/${encodeURIComponent(attemptId)}/finish`, {
        method: "POST",
      });
      const responseText = await response.text();
      let body: { error?: string; resultId?: string } | null = null;
      if (responseText) {
        try {
          body = JSON.parse(responseText) as { error?: string; resultId?: string };
        } catch {
          if (response.ok) throw new Error("Server mengirim respons penyelesaian yang tidak valid.");
        }
      }
      if (!response.ok) {
        throw new Error(body?.error ?? `Gagal memproses ujian (HTTP ${response.status}).`);
      }
      if (!body?.resultId) throw new Error("Proses penilaian belum menghasilkan data.");
      window.location.reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal memproses ulang ujian.");
    } finally {
      setLoading(false);
      setRetrying(false);
    }
  }

  return <main className="page-wrap">
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div><Link href="/" className="text-sm font-semibold text-emerald-800 hover:underline">← Beranda</Link><p className="eyebrow mt-6">Hasil asesmen</p><h1 className="page-title">Laporan hasil ujian</h1><p className="page-lead">Ringkasan ini bersumber dari hasil resmi yang tersimpan untuk percobaan Anda.</p></div>
      {result?.pdfAvailable && <a className="btn" href={`/api/results/${encodeURIComponent(attemptId)}/download-pdf`} download>↓ Unduh laporan PDF</a>}
    </header>
    {loading && <div className="panel panel-pad" role="status">Memuat hasil resmi…</div>}
    {error && <div className="status-box status-error" role="alert"><strong>Hasil belum dapat ditampilkan.</strong><p className="mt-1">{error}</p><p className="mt-1 text-sm">Pastikan Anda membuka tautan hasil dengan sesi peserta yang sama saat mengikuti ujian. Jika penyimpanan belum selesai, sistem akan memeriksa ulang otomatis. Anda juga dapat meminta pemeriksaan ulang.</p><button type="button" className="btn btn-secondary mt-4" onClick={retryFinalization} disabled={retrying}>{retrying ? "Memeriksa..." : "Coba lagi"}</button></div>}
    {result && <>
      <ResultSummaryCard name={result.participant.fullName} attemptNumber={result.attemptNumber} completedAt={result.completedAt} finalScore={result.finalScore} statusResult={result.statusResult} />
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="panel panel-pad"><h2 className="text-lg font-bold">Profil kompetensi</h2><p className="muted mt-1 text-sm">Perbandingan skor kategori dari asesmen.</p><CategoryRadarChart data={result.categories} /></section>
        <section className="panel panel-pad"><h2 className="text-lg font-bold">Profil DISC</h2><p className="muted mt-1 text-sm">Ringkasan kecenderungan D, I, S, dan C.</p><DiscQuadrantChart data={result.disc} /></section>
        <section className="panel panel-pad lg:col-span-2"><h2 className="text-lg font-bold">Rincian subkategori</h2><p className="muted mt-1 text-sm">Skor setiap subkategori yang tersedia.</p><SubcategoryBarChart data={result.subcategories} /></section>
        <div className="lg:col-span-2"><AiNarrativePanel analysis={result.aiAnalysis} status={result.aiAnalysisStatus} /></div>
      </div>
      <section className="panel mt-5 flex flex-wrap items-center justify-between gap-4 p-5">
        <div><h2 className="font-bold">Simpan salinan hasil</h2><p className="muted mt-1 text-sm">{result.pdfAvailable ? "Dokumen laporan PDF siap diunduh." : "Laporan PDF sedang disiapkan. Status diperbarui otomatis."}</p></div>
        {result.pdfAvailable ? <a className="btn btn-secondary" href={`/api/results/${encodeURIComponent(attemptId)}/download-pdf`} download>Unduh PDF</a> : <span className="badge badge-amber">Belum tersedia</span>}
      </section>
    </>}
  </main>;
}
