"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Badge from "@/components/ui/badge";
import QuestionPreviewModal from "@/components/questions/question-preview-modal";

type Question = { question_id: string; type_id: string; type_name?: string; question_text: string; question_url?: string | null; content_status: string; answers: Array<{ answer_id: string; answer_text: string; answer_url?: string | null }> };
export default function QuestionsPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState<Question | null>(null);
  const [pendingId, setPendingId] = useState("");
  const refresh = useCallback(async () => {
    const response = await fetch("/api/admin/questions", { cache: "no-store" });
    const body = await response.json() as { questions?: Question[]; error?: string };
    if (!response.ok) throw new Error(body.error ?? "Gagal memuat bank soal.");
    setQuestions(body.questions ?? []);
  }, []);
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      refresh().catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Gagal memuat bank soal."); })
        .finally(() => { if (active) setLoading(false); });
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [refresh]);
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("id-ID");
    return questions.filter((question) => !term || `${question.question_id} ${question.type_id} ${question.question_text}`.toLocaleLowerCase("id-ID").includes(term));
  }, [questions, query]);
  async function changeStatus(question: Question) {
    const next = question.content_status === "PUBLISHED" ? "ARCHIVED" : "PUBLISHED";
    setPendingId(question.question_id); setError("");
    try {
      const response = await fetch(`/api/admin/questions/${encodeURIComponent(question.question_id)}/status`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ content_status: next }) });
      const body = await response.json() as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Status soal tidak dapat diubah.");
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Status soal tidak dapat diubah."); }
    finally { setPendingId(""); }
  }
  return <div>
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Kelola konten</p><h1 className="page-title">Bank soal</h1><p className="page-lead">Tinjau, pratinjau, publikasikan, atau arsipkan soal asesmen.</p></div><Link href="/dashboard/questions/new" className="btn">+ Tambah soal</Link></header>
    <label className="mb-4 block max-w-lg"><span className="field-label">Cari soal</span><input className="field-control" placeholder="ID, tipe, atau kata dalam soal" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
    {error && <p className="status-box status-error mb-4" role="alert">{error}</p>}
    {loading && <p role="status" className="muted">Memuat bank soal…</p>}
    {!loading && !error && <div className="data-table-wrap panel"><table className="data-table">
      <thead><tr><th>ID</th><th>Tipe</th><th>Soal</th><th>Jawaban</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>{filtered.map((question) => <tr key={question.question_id}>
        <td className="font-bold">{question.question_id}</td><td>{question.type_name ?? question.type_id}</td>
        <td className="max-w-md"><span className="line-clamp-2">{question.question_text}</span></td><td>{question.answers?.length ?? 0}</td>
        <td><Badge tone={question.content_status === "PUBLISHED" ? "green" : "amber"}>{question.content_status}</Badge></td>
        <td><div className="flex flex-wrap gap-2"><button className="btn btn-secondary min-h-9 px-3 py-1 text-xs" onClick={() => setPreview(question)}>Pratinjau</button><Link className="btn btn-secondary min-h-9 px-3 py-1 text-xs" href={`/dashboard/questions/${encodeURIComponent(question.question_id)}`}>Ubah</Link><button className="btn min-h-9 px-3 py-1 text-xs" disabled={pendingId === question.question_id} onClick={() => void changeStatus(question)}>{pendingId === question.question_id ? "…" : question.content_status === "PUBLISHED" ? "Arsipkan" : "Publikasikan"}</button></div></td>
      </tr>)}</tbody>
    </table>{!filtered.length && <p className="muted p-8 text-center">{questions.length ? "Tidak ada soal yang cocok." : "Belum ada soal dari server."}</p>}</div>}
    <QuestionPreviewModal question={preview} open={Boolean(preview)} onClose={() => setPreview(null)} />
  </div>;
}
