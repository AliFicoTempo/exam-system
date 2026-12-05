function clock(seconds: number) {
  const safe = Math.max(0, seconds);
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

export default function DualTimerBar({ globalSeconds, questionSeconds, questionNumber, totalQuestions }: {
  globalSeconds: number; questionSeconds: number | null; questionNumber: number; totalQuestions: number;
}) {
  const globalUrgent = globalSeconds <= 300;
  const questionUrgent = questionSeconds !== null && questionSeconds <= 20;
  return <section aria-label="Waktu ujian" className="space-y-3">
    <div className="exam-timer-row">
      <div className="timer-card" aria-live="polite">
        <small>Waktu keseluruhan</small>
        <span className={`timer-value ${globalUrgent ? "text-amber-300" : ""}`}>{clock(globalSeconds)}</span>
      </div>
      <div className="timer-card" aria-live="polite">
        <small>Waktu soal ini</small>
        <span className={`timer-value ${questionUrgent ? "text-amber-300" : ""}`}>{questionSeconds === null ? "--:--" : clock(questionSeconds)}</span>
      </div>
    </div>
    <div className="flex items-center justify-between gap-3 text-sm text-slate-600">
      <span>Soal {questionNumber} dari {totalQuestions}</span>
      <span>{Math.round((questionNumber / Math.max(1, totalQuestions)) * 100)}% selesai</span>
    </div>
    <div className="progress-track" role="progressbar" aria-label="Progres ujian" aria-valuenow={questionNumber} aria-valuemin={0} aria-valuemax={totalQuestions}>
      <div className="progress-fill" style={{ width: `${(questionNumber / Math.max(1, totalQuestions)) * 100}%` }} />
    </div>
  </section>;
}
