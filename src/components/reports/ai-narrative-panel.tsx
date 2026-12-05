import Badge from "@/components/ui/badge";

function renderValue(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return null;
}

export default function AiNarrativePanel({ analysis, status }: { analysis: Record<string, unknown> | null; status: string }) {
  const ready = Boolean(analysis) && ["COMPLETED", "READY", "SUCCESS"].includes(status.toUpperCase());
  const paragraphs = analysis ? Object.entries(analysis).flatMap(([key, value]) => {
    const text = renderValue(value);
    if (!text) return [];
    return [{ label: key.replace(/[_-]/g, " "), text }];
  }) : [];
  const lists = analysis ? Object.entries(analysis).flatMap(([key, value]) => {
    if (!Array.isArray(value)) return [];
    const items = value.filter((item): item is string => typeof item === "string");
    return items.length ? [{ label: key.replace(/[_-]/g, " "), items }] : [];
  }) : [];
  return <section className="panel panel-pad">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="eyebrow">Analisis laporan</p><h2 className="mt-1 text-xl font-bold">Catatan untuk pengembangan diri</h2></div><Badge tone={ready ? "green" : status.toUpperCase().includes("FAIL") ? "red" : "amber"}>{status || "PENDING"}</Badge></div>
    {!ready && <p className="muted mt-4 text-sm leading-6">{status.toUpperCase().includes("FAIL") ? "Analisis otomatis belum berhasil dibuat. Silakan hubungi administrator." : "Analisis naratif sedang disiapkan. Muat ulang halaman nanti untuk memeriksa pembaruan."}</p>}
    {ready && (paragraphs.length > 0 || lists.length > 0) && <div className="mt-5 space-y-4">
      {paragraphs.map((item) => <div key={item.label}><h3 className="font-bold capitalize">{item.label}</h3><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600">{item.text}</p></div>)}
      {lists.map((item) => <div key={item.label}><h3 className="font-bold capitalize">{item.label}</h3><ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-600">{item.items.map((text, index) => <li key={`${item.label}-${index}`}>{text}</li>)}</ul></div>)}
    </div>}
    {ready && !paragraphs.length && !lists.length && <p className="muted mt-4 text-sm">Analisis tersedia di laporan PDF.</p>}
  </section>;
}
