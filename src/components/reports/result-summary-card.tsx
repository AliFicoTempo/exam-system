import Badge from "@/components/ui/badge";

export default function ResultSummaryCard({ name, attemptNumber, completedAt, finalScore, statusResult }: {
  name: string; attemptNumber: number; completedAt: string | null; finalScore: number | null; statusResult: string | null;
}) {
  const tone = statusResult === "LULUS" ? "green" : statusResult === "GAGAL" ? "red" : "amber";
  return <section className="panel panel-pad">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><p className="eyebrow">Ringkasan asesmen</p><h2 className="mt-2 text-2xl font-bold">{name}</h2><p className="muted mt-1 text-sm">Percobaan ke-{attemptNumber}{completedAt ? ` · ${new Date(completedAt).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}` : ""}</p></div>
      <Badge tone={tone}>{statusResult ?? "Dalam proses"}</Badge>
    </div>
    <div className="mt-6 grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl bg-slate-50 p-4"><p className="metric-label">Skor akhir</p><p className="metric-value">{finalScore === null ? "—" : finalScore.toLocaleString("id-ID", { maximumFractionDigits: 2 })}</p></div>
      <div className="rounded-xl bg-slate-50 p-4"><p className="metric-label">Status hasil</p><p className="mt-3 text-xl font-bold">{statusResult ?? "Belum tersedia"}</p></div>
    </div>
  </section>;
}
