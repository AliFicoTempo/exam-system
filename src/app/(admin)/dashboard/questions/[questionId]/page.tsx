"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import QuestionForm from "@/components/questions/question-form";
import type { QuestionInput } from "@/lib/validators/question.schema";

type QuestionRecord = QuestionInput & { content_status?: string };
export default function EditQuestionPage() {
  const { questionId } = useParams<{ questionId: string }>();
  const router = useRouter();
  const [question, setQuestion] = useState<QuestionRecord | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    fetch(`/api/admin/questions/${encodeURIComponent(questionId)}`, { cache: "no-store" }).then(async (response) => {
      const body = await response.json() as { question?: QuestionRecord; error?: string };
      if (!response.ok || !body.question) throw new Error(body.error ?? "Soal tidak ditemukan.");
      if (active) setQuestion(body.question);
    }).catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Gagal memuat soal."); });
    return () => { active = false; };
  }, [questionId]);
  return <div>
    <Link href="/dashboard/questions" className="text-sm font-bold text-emerald-800 hover:underline">← Bank soal</Link>
    <header className="my-6"><p className="eyebrow">Ubah konten</p><h1 className="page-title">Edit soal {questionId}</h1><p className="page-lead">Perubahan disimpan ke bank soal melalui API administrator.</p></header>
    {error && <p className="status-box status-error" role="alert">{error}</p>}
    {!question && !error && <p className="muted" role="status">Memuat detail soal…</p>}
    {question && <QuestionForm initial={question} onSaved={() => { router.push("/dashboard/questions"); router.refresh(); }} />}
  </div>;
}
