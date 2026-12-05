"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import QuestionForm from "@/components/questions/question-form";

export default function NewQuestionPage() {
  const router = useRouter();
  return <div>
    <Link href="/dashboard/questions" className="text-sm font-bold text-emerald-800 hover:underline">← Bank soal</Link>
    <header className="my-6"><p className="eyebrow">Bank soal</p><h1 className="page-title">Tambah soal</h1><p className="page-lead">Tentukan ID soal, tipe, teks, pilihan jawaban, media, dan bobot penilaian.</p></header>
    <QuestionForm onSaved={() => { router.push("/dashboard/questions"); router.refresh(); }} />
  </div>;
}
