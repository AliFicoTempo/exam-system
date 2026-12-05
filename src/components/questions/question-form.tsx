"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { QuestionInput } from "@/lib/validators/question.schema";
import { Input, Textarea } from "@/components/ui/input";
import MediaDropzone from "@/components/questions/media-dropzone";
import AnswerWeightEditor from "@/components/questions/answer-weight-editor";

type Subcategory = { subcat_id: string; subcat_name: string };
type Category = { category_id: string; category_name: string; subcategories: Subcategory[] };
type Answer = QuestionInput["answers"][number];
const blankAnswer = (number: number): Answer => ({ answer_id: `A${number}`, answer_text: "", answer_url: null, is_true: false, values: [] });
const blankQuestion = (): QuestionInput => ({ question_id: "", type_id: "QT001", question_text: "", question_url: null, is_scored: true, answers: [blankAnswer(1), blankAnswer(2)] });

export default function QuestionForm({ initial, onSaved }: { initial?: QuestionInput | null; onSaved?: () => void }) {
  const [question, setQuestion] = useState<QuestionInput>(initial ?? blankQuestion());
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryError, setCategoryError] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const isEssay = ["QT002", "ESSAY"].includes(question.type_id.toUpperCase());
  useEffect(() => {
    let active = true;
    fetch("/api/admin/categories", { cache: "no-store" }).then(async (response) => {
      const body = await response.json() as { categories?: Category[]; error?: string };
      if (!response.ok) throw new Error(body.error ?? "Gagal memuat kategori.");
      if (active) setCategories(body.categories ?? []);
    }).catch((cause: unknown) => { if (active) setCategoryError(cause instanceof Error ? cause.message : "Gagal memuat kategori."); });
    return () => { active = false; };
  }, []);
  function updateAnswer(index: number, patch: Partial<Answer>) {
    setQuestion((current) => ({ ...current, answers: current.answers.map((answer, i) => i === index ? { ...answer, ...patch } : answer) }));
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setError("");
    const data = { ...question, answers: isEssay ? [] : question.answers };
    try {
      const response = await fetch(initial ? `/api/admin/questions/${encodeURIComponent(question.question_id)}` : "/api/admin/questions", {
        method: initial ? "PATCH" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data),
      });
      const body = await response.json() as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Soal tidak dapat disimpan.");
      onSaved?.();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Soal tidak dapat disimpan."); }
    finally { setPending(false); }
  }
  return <form onSubmit={submit} className="space-y-5">
    <section className="panel panel-pad">
      <div className="mb-5"><h2 className="text-lg font-bold">Informasi soal</h2><p className="muted mt-1 text-sm">Gunakan ID yang konsisten dengan konfigurasi asesmen.</p></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="ID soal" name="question_id" required maxLength={10} value={question.question_id} disabled={Boolean(initial)} onChange={(event) => setQuestion({ ...question, question_id: event.target.value })} />
        <Input label="ID tipe soal" name="type_id" required maxLength={20} value={question.type_id} onChange={(event) => setQuestion({ ...question, type_id: event.target.value })} hint='Gunakan QT001 untuk pilihan tunggal dan QT002 untuk esai.' />
        <div className="sm:col-span-2"><Textarea label="Teks soal" name="question_text" required rows={4} value={question.question_text} onChange={(event) => setQuestion({ ...question, question_text: event.target.value })} /></div>
        <label className="flex items-start gap-3 rounded-lg bg-slate-50 p-3 text-sm sm:col-span-2"><input type="checkbox" checked={question.is_scored} onChange={(event) => setQuestion({ ...question, is_scored: event.target.checked })} className="mt-1 accent-emerald-800" /><span><strong>Soal dinilai</strong><span className="mt-1 block text-slate-500">Nonaktifkan bila jawaban tidak berkontribusi pada skor.</span></span></label>
      </div>
      <div className="mt-4"><MediaDropzone label="Gambar soal (opsional)" value={question.question_url ?? ""} onChange={(url) => setQuestion({ ...question, question_url: url || null })} /></div>
    </section>
    {!isEssay && <section className="panel panel-pad">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-bold">Pilihan jawaban</h2><p className="muted mt-1 text-sm">Tandai jawaban yang benar bila relevan dan atur bobot kategori.</p></div><button type="button" className="btn btn-secondary min-h-9 px-3 py-1 text-sm" onClick={() => setQuestion((current) => ({ ...current, answers: [...current.answers, blankAnswer(current.answers.length + 1)] }))}>+ Tambah pilihan</button></div>
      {question.answers.map((answer, index) => <fieldset key={`${answer.answer_id}-${index}`} className="mb-4 rounded-xl border border-slate-200 p-4 last:mb-0">
        <legend className="px-2 text-sm font-bold">Pilihan {String.fromCharCode(65 + index)}</legend>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
          <Input label="ID jawaban" name={`answer_id_${index}`} required maxLength={15} value={answer.answer_id} onChange={(event) => updateAnswer(index, { answer_id: event.target.value })} />
          <label className="flex items-center gap-2 self-end rounded-lg bg-slate-50 p-3 text-sm"><input type="checkbox" checked={answer.is_true} onChange={(event) => updateAnswer(index, { is_true: event.target.checked })} className="accent-emerald-800" />Jawaban benar</label>
          <div className="sm:col-span-2"><Textarea label="Teks pilihan" name={`answer_text_${index}`} required rows={2} value={answer.answer_text} onChange={(event) => updateAnswer(index, { answer_text: event.target.value })} /></div>
        </div>
        <div className="mt-4"><MediaDropzone label={`Gambar pilihan ${String.fromCharCode(65 + index)} (opsional)`} value={answer.answer_url ?? ""} onChange={(url) => updateAnswer(index, { answer_url: url || null })} /></div>
        <AnswerWeightEditor values={answer.values} subcategories={categories.flatMap((category) => category.subcategories ?? [])} onChange={(values) => updateAnswer(index, { values })} />
        {question.answers.length > 2 && <button type="button" className="mt-3 text-sm font-semibold text-red-700 underline" onClick={() => setQuestion((current) => ({ ...current, answers: current.answers.filter((_, i) => i !== index) }))}>Hapus pilihan ini</button>}
      </fieldset>)}
      {categoryError && <p className="status-box status-error mt-4">Daftar subkategori gagal dimuat: {categoryError}</p>}
    </section>}
    {error && <p className="status-box status-error" role="alert">{error}</p>}
    <div className="flex flex-wrap justify-end gap-3"><button type="button" className="btn btn-secondary" onClick={() => window.history.back()}>Batal</button><button className="btn" disabled={pending}>{pending ? "Menyimpan…" : initial ? "Simpan perubahan" : "Buat soal"}</button></div>
  </form>;
}
