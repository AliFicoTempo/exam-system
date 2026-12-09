"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import ExamCardboard from "@/components/exams/exam-cardboard";
import DualTimerBar from "@/components/exams/dual-timer-bar";
import { ViolationGuard } from "@/components/exams/violation-guard";
import { playUiSound } from "@/lib/ui-sounds";

type Question = {
  question_id: string; type_id: string; question_text: string; question_url: string | null;
  answers: Array<{ answer_id: string; answer_text: string; answer_url: string | null }>;
};
type ExamState = {
  attemptStatus: string; serverTime: string; deadlineAt: string; questionDeadlineAt?: string | null;
  currentQuestionIndex: number | null; question: Question | null; totalQuestions: number;
};
const emptyAnswerMessage = "Pilih jawaban sebelum melanjutkan.";

export default function ExamPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const [exam, setExam] = useState<ExamState | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [essay, setEssay] = useState("");
  const [globalSeconds, setGlobalSeconds] = useState<number | null>(null);
  const [questionSeconds, setQuestionSeconds] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [showQuestionTimeout, setShowQuestionTimeout] = useState(false);
  const skipLock = useRef("");
  const globalExpiryLock = useRef(false);
  const serverOffsetMs = useRef(0);
  const previousQuestionId = useRef<string | null>(null);
  const warningDeadline = useRef<string | null>(null);
  const lastWarningSecond = useRef<number | null>(null);

  useEffect(() => {
    const questionId = exam?.question?.question_id;
    if (!questionId) return;
    if (previousQuestionId.current !== null && previousQuestionId.current !== questionId) {
      playUiSound("panel_expand");
    }
    previousQuestionId.current = questionId;
  }, [exam?.question?.question_id]);

  const serverNow = useCallback(() => Date.now() + serverOffsetMs.current, []);
  const updateClocks = useCallback((state: ExamState) => {
    setGlobalSeconds(Math.max(0, Math.ceil((new Date(state.deadlineAt).getTime() - serverNow()) / 1000)));
    setQuestionSeconds(state.questionDeadlineAt
      ? Math.max(0, Math.ceil((new Date(state.questionDeadlineAt).getTime() - serverNow()) / 1000))
      : null);
  }, [serverNow]);

  const loadState = useCallback(async () => {
    const response = await fetch(`/api/exam/${encodeURIComponent(attemptId)}/state`, { cache: "no-store" });
    const state = await response.json() as ExamState & { error?: string };
    if (!response.ok) throw new Error(state.error ?? "Gagal memuat ujian.");
    setExam(state);
    setSelectedAnswer("");
    setEssay("");
    serverOffsetMs.current = new Date(state.serverTime).getTime() - Date.now();
    updateClocks(state);
    if (state.attemptStatus === "EXPIRED" || (state.attemptStatus === "IN_PROGRESS" && state.currentQuestionIndex === null)) {
      const finish = await fetch(`/api/exam/${encodeURIComponent(attemptId)}/finish`, { method: "POST" });
      if (!finish.ok) throw new Error("Gagal menyimpan status akhir ujian.");
      setExam({ ...state, attemptStatus: state.attemptStatus === "EXPIRED" ? "EXPIRED" : "COMPLETED" });
    }
  }, [attemptId, updateClocks]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      loadState().catch((error: unknown) => { if (active) setMessage(error instanceof Error ? error.message : "Gagal memuat ujian."); });
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [loadState]);

  const submitSkip = useCallback(async () => {
    if (!exam || exam.currentQuestionIndex === null || pending || exam.attemptStatus !== "IN_PROGRESS") return;
    const key = `${exam.currentQuestionIndex}:${exam.questionDeadlineAt ?? ""}`;
    if (skipLock.current === key) return;
    skipLock.current = key;
    setPending(true);
    setMessage("Waktu soal habis. Mencatat soal sebagai dilewati…");
    try {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 900));
      const response = await fetch(`/api/exam/${encodeURIComponent(attemptId)}/answer`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ question_index: exam.currentQuestionIndex, skip: true }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Soal yang dilewati belum dapat disimpan.");
      await loadState();
      setMessage("");
      setShowQuestionTimeout(false);
    } catch (error) {
      skipLock.current = "";
      setShowQuestionTimeout(false);
      setMessage(error instanceof Error ? error.message : "Gagal melewati soal.");
    } finally { setPending(false); }
  }, [attemptId, exam, loadState, pending]);

  useEffect(() => {
    if (!exam || exam.attemptStatus !== "IN_PROGRESS") return;
    if (warningDeadline.current !== exam.questionDeadlineAt) {
      warningDeadline.current = exam.questionDeadlineAt ?? null;
      lastWarningSecond.current = null;
    }
    const timer = window.setInterval(() => {
      const globalRemaining = Math.max(0, Math.ceil((new Date(exam.deadlineAt).getTime() - serverNow()) / 1000));
      setGlobalSeconds(globalRemaining);
      if (globalRemaining === 0) {
        if (!globalExpiryLock.current) {
          globalExpiryLock.current = true;
          void loadState().catch((error: unknown) => {
            globalExpiryLock.current = false;
            setMessage(error instanceof Error ? error.message : "Waktu ujian berakhir.");
          });
        }
        return;
      }
      if (exam.questionDeadlineAt) {
        const remaining = Math.max(0, Math.ceil((new Date(exam.questionDeadlineAt).getTime() - serverNow()) / 1000));
        setQuestionSeconds(remaining);
        if (remaining > 0 && remaining <= 3 && lastWarningSecond.current !== remaining) {
          lastWarningSecond.current = remaining;
          playUiSound("warning");
        }
        if (remaining === 0) {
          setShowQuestionTimeout(true);
          void submitSkip();
        }
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [exam, loadState, serverNow, submitSkip]);

  async function submitAnswer() {
    if (!exam?.question || exam.currentQuestionIndex === null) return;
    const isEssay = ["QT002", "ESSAY"].includes(exam.question.type_id.toUpperCase());
    if (isEssay ? !essay.trim() : !selectedAnswer) { setMessage(emptyAnswerMessage); return; }
    setPending(true); setMessage("");
    try {
      const response = await fetch(`/api/exam/${encodeURIComponent(attemptId)}/answer`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ question_index: exam.currentQuestionIndex, ...(isEssay ? { essay_answer: essay } : { answer_id: selectedAnswer }) }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Jawaban tidak tersimpan.");
      playUiSound("success_blip");
      await loadState();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Jawaban tidak tersimpan.");
    } finally { setPending(false); }
  }

  if (!exam) return <main className="narrow-wrap"><div className={message ? "status-box status-error" : "panel panel-pad"} role={message ? "alert" : "status"}>{message || "Menyiapkan ujian…"}</div></main>;
  if (exam.attemptStatus !== "IN_PROGRESS" || !exam.question) {
    return <main className="narrow-wrap"><section className="panel panel-pad text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-2xl text-emerald-800" aria-hidden="true">✓</div>
      <h1 className="mt-4 text-2xl font-bold">Ujian selesai</h1><p className="muted mt-2">Status ujian: {exam.attemptStatus === "IN_PROGRESS" ? "PROSES PENILAIAN harap tunggu." : exam.attemptStatus}</p>
      <p className="mt-4 text-sm leading-6 text-slate-600">Terima kasih telah menyelesaikan asesmen. Hasil dapat dibuka setelah proses penilaian tersedia.</p>
      <Link href={`/result/${encodeURIComponent(attemptId)}`} className="btn mt-6">Lihat hasil ujian</Link>
    </section></main>;
  }
  return <main className="narrow-wrap">
    <ViolationGuard attemptId={attemptId} onViolation={() => { void loadState(); }} />
    {showQuestionTimeout && <div className="modal-backdrop" role="alertdialog" aria-modal="true" aria-labelledby="question-timeout-title">
      <section className="modal-card max-w-md text-center">
        <h2 id="question-timeout-title" className="text-xl font-bold text-amber-700">Waktu pertanyaan habis</h2>
        <p className="mt-3 text-sm leading-6 text-slate-700">Pertanyaan ini akan dilewati otomatis. Ujian akan dilanjutkan sebentar lagi.</p>
      </section>
    </div>}
    <header className="mb-5 flex items-center justify-between gap-3">
      <div className="brand-mark"><span className="brand-icon" aria-hidden="true">A</span><span>Asesmen berlangsung</span></div>
      <span className="badge">Jangan tutup halaman ini</span>
    </header>
    <div className="mb-5 panel panel-pad"><DualTimerBar globalSeconds={globalSeconds ?? 0} questionSeconds={questionSeconds} questionNumber={(exam.currentQuestionIndex ?? 0) + 1} totalQuestions={exam.totalQuestions} /></div>
    <ExamCardboard question={exam.question} selectedAnswer={selectedAnswer} essay={essay} pending={pending} message={message} onSelect={setSelectedAnswer} onEssay={setEssay} onSubmit={submitAnswer} />
  </main>;
}
