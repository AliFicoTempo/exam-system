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
  const hasImageOptions =
    question.answers.length > 0 && question.answers.every((answer) => Boolean(answer.answer_url));
  return <section className="panel panel-pad">
    <p className="eyebrow">Jawaban Anda</p>
    <h1 className="mt-3 whitespace-pre-wrap text-xl font-bold leading-relaxed sm:text-2xl">{question.question_text}</h1>
    {question.question_url && <Image src={question.question_url} alt="Ilustrasi untuk soal" width={1000} height={700} unoptimized className="mt-5 max-h-80 w-auto max-w-full rounded-lg object-contain" />}
    {isEssay ? <label className="mt-6 block">
      <span className="field-label">Tuliskan jawaban esai</span>
      <textarea value={essay} onChange={(event) => onEssay(event.target.value)} rows={7} maxLength={5000} className="field-control" placeholder="Ketik jawaban Anda…" />
      <span className="mt-1 block text-right text-xs text-slate-500">{essay.length}/5000</span>
    </label> : <fieldset className={hasImageOptions ? "mt-6 grid grid-cols-2 gap-2 sm:gap-3" : "mt-6 space-y-3"}>
      <legend className={`mb-3 text-sm font-bold text-slate-700${hasImageOptions ? " col-span-2" : ""}`}>Pilih satu jawaban</legend>
      {question.answers.map((answer, index) => {
        const marker = String.fromCharCode(65 + index);
        return hasImageOptions ? <label key={answer.answer_id} className="answer-option flex-col items-stretch gap-2 p-2">
          <span className="flex min-w-0 items-center gap-2">
            <input type="radio" name={`answer-${question.question_id}`} value={answer.answer_id} checked={selectedAnswer === answer.answer_id} onChange={() => onSelect(answer.answer_id)} className="h-4 w-4 shrink-0 accent-emerald-800" />
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold">{marker}</span>
            {answer.answer_text && <span className="min-w-0 text-sm">{answer.answer_text}</span>}
          </span>
          {answer.answer_url && <Image src={answer.answer_url} alt={`Ilustrasi jawaban ${marker}`} width={700} height={500} unoptimized className="mx-auto h-28 w-full rounded-md object-contain sm:h-36" />}
        </label> : <label key={answer.answer_id} className="answer-option">
          <input type="radio" name={`answer-${question.question_id}`} value={answer.answer_id} checked={selectedAnswer === answer.answer_id} onChange={() => onSelect(answer.answer_id)} className="mt-1 h-4 w-4 accent-emerald-800" />
          <span className="min-w-0 flex-1"><span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-bold">{marker}</span>{answer.answer_text}
            {answer.answer_url && <Image src={answer.answer_url} alt={`Ilustrasi jawaban ${marker}`} width={700} height={500} unoptimized className="mt-3 max-h-48 w-auto max-w-full rounded-md object-contain" />}
          </span>
        </label>;
      })}
      {!question.answers.length && <p className="status-box status-error col-span-2">Pilihan jawaban soal ini tidak tersedia. Hubungi admin melalui pengawas.</p>}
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
