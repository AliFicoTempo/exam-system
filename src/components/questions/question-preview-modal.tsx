"use client";

import Modal from "@/components/ui/modal";
import Image from "next/image";

type Question = { question_id: string; type_id: string; question_text: string; question_url?: string | null; answers?: Array<{ answer_id: string; answer_text: string; answer_url?: string | null }> };
export default function QuestionPreviewModal({ question, open, onClose }: { question: Question | null; open: boolean; onClose: () => void }) {
  return <Modal open={open && Boolean(question)} onClose={onClose} title="Pratinjau soal">
    {question && <article>
      <div className="flex flex-wrap gap-2"><span className="badge">ID {question.question_id}</span><span className="badge">{question.type_id}</span></div>
      <h3 className="mt-4 whitespace-pre-wrap text-lg font-bold leading-relaxed">{question.question_text}</h3>
      {question.question_url && <Image src={question.question_url} alt="Gambar soal" width={900} height={600} unoptimized className="mt-4 max-h-72 w-auto max-w-full rounded-lg object-contain" />}
      {!!question.answers?.length && <ol className="mt-5 space-y-3">{question.answers.map((answer, index) => <li key={answer.answer_id} className="rounded-lg border border-slate-200 p-3"><strong>{String.fromCharCode(65 + index)}.</strong> {answer.answer_text}{answer.answer_url && <Image src={answer.answer_url} alt={`Gambar pilihan ${index + 1}`} width={600} height={400} unoptimized className="mt-2 max-h-40 w-auto max-w-full object-contain" />}</li>)}</ol>}
    </article>}
  </Modal>;
}
