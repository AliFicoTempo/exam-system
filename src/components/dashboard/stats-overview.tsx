"use client";

type Attempt = { attempt_status?: string | null; status_result?: string | null; ai_analysis_status?: string | null; pdf_storage_key?: string | null };
export default function StatsOverview({ attempts, questionCount }: { attempts: Attempt[]; questionCount: number }) {
  const completed = attempts.filter((item) => item.attempt_status === "COMPLETED" || item.attempt_status === "EXPIRED").length;
  const inProgress = attempts.filter((item) => item.attempt_status === "IN_PROGRESS").length;
  const waiting = attempts.filter((item) => item.ai_analysis_status && !["COMPLETED", "READY", "SUCCESS"].includes(item.ai_analysis_status)).length;
  const metrics = [
    ["Total percobaan", attempts.length.toLocaleString("id-ID"), "Seluruh percobaan tercatat"],
    ["Sedang berlangsung", inProgress.toLocaleString("id-ID"), "Percobaan dengan status aktif"],
    ["Selesai", completed.toLocaleString("id-ID"), "Selesai atau melewati batas waktu"],
    ["Bank soal", questionCount.toLocaleString("id-ID"), "Jumlah soal tersedia"],
  ];
  return <section aria-label="Ringkasan data saat ini">
    <div className="metric-grid">{metrics.map(([label, value, hint]) => <article className="metric-card" key={label}><p className="metric-label">{label}</p><p className="metric-value">{value}</p><p className="mt-1 text-xs text-slate-500">{hint}</p></article>)}</div>
    <p className="mt-4 text-xs text-slate-500">{waiting} hasil memiliki status analisis selain selesai.</p>
  </section>;
}
