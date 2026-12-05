"use client";

import Image from "next/image";

type Question = {
  question_id: string; type_id: string; question_text: string; question_url: string | null;
  answers: Array<{ answer_id: string; answer_text: string; answer_url: string | null }>;
};

export default function ExamCardboard({ question, selectedAnswer, essay, pending, message, onSelect, onEssay, onSubmit }: {
  question: Question; selectedAnswer: string; essay: string; pending: boolean; message: string;
  onSelect: (id: string) => void; onEssay: (value: string) => void; onSubmit: () => void;
}) {
  const isEssay = ["QT002", "ESSAY"].includes(question.type_id.toUpperCase());
  return <section className="panel panel-pad">
    <p className="eyebrow">Jawaban Anda</p>
    <h1 className="mt-3 whitespace-pre-wrap text-xl font-bold leading-relaxed sm:text-2xl">{question.question_text}</h1>
    {question.question_url && <Image src={question.question_url} alt="Ilustrasi untuk soal" width={1000} height={700} unoptimized className="mt-5 max-h-80 w-auto max-w-full rounded-lg object-contain" />}
    {isEssay ? <label className="mt-6 block">
      <span className="field-label">Tuliskan jawaban esai</span>
      <textarea value={essay} onChange={(event) => onEssay(event.target.value)} rows={7} maxLength={5000} className="field-control" placeholder="Ketik jawaban Anda…" />
      <span className="mt-1 block text-right text-xs text-slate-500">{essay.length}/5000</span>
    </label> : <fieldset className="mt-6 space-y-3">
      <legend className="mb-3 text-sm font-bold text-slate-700">Pilih satu jawaban</legend>
      {question.answers.map((answer, index) => <label key={answer.answer_id} className="answer-option">
        <input type="radio" name={`answer-${question.question_id}`} value={answer.answer_id} checked={selectedAnswer === answer.answer_id} onChange={() => onSelect(answer.answer_id)} className="mt-1 h-4 w-4 accent-emerald-800" />
        <span className="min-w-0 flex-1"><span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-bold">{String.fromCharCode(65 + index)}</span>{answer.answer_text}
          {answer.answer_url && <Image src={answer.answer_url} alt={`Ilustrasi jawaban ${String.fromCharCode(65 + index)}`} width={700} height={500} unoptimized className="mt-3 max-h-48 w-auto max-w-full rounded-md object-contain" />}
        </span>
      </label>)}
      {!question.answers.length && <p className="status-box status-error">Pilihan jawaban soal ini tidak tersedia. Hubungi admin melalui pengawas.</p>}
    </fieldset>}
    {message && <p role="alert" className="status-box status-error mt-4">{message}</p>}
    <div className="mt-7 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-slate-500">Jawaban terkirim tidak dapat diubah. Tombol kembali tidak tersedia.</p>
      <button onClick={onSubmit} disabled={pending || (isEssay ? !essay.trim() : !selectedAnswer)} className="btn min-w-48">
        {pending ? "Menyimpan jawaban…" : "Kunci jawaban & lanjut"}
      </button>
    </div>
  </section>;
}
