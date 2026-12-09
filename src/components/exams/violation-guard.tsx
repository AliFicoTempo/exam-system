"use client";

import { useEffect, useRef, useState } from "react";
import { playUiSound } from "@/lib/ui-sounds";

export function ViolationGuard({
  attemptId,
  onViolation,
}: {
  attemptId: string;
  onViolation?: () => void;
}) {
  const [warning, setWarning] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [warningSession, setWarningSession] = useState(0);
  const pendingViolation = useRef(false);

  useEffect(() => {
    if (!warning) return;
    setCountdown(3);
    const timer = window.setInterval(() => {
      setCountdown((current) => {
        if (current <= 1) {
          window.clearInterval(timer);
          setWarning(false);
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [warning, warningSession]);

  useEffect(() => {
    if (warning) playUiSound("blocked");
  }, [warning, warningSession]);

  useEffect(() => {
    async function recordViolation() {
      try {
        await fetch(`/api/exam/${encodeURIComponent(attemptId)}/violation`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            client_event_id: crypto.randomUUID(),
            violation_type: "TAB_HIDDEN",
            occurred_at_client: new Date().toISOString(),
            metadata: {},
          }),
          keepalive: true,
        });
        onViolation?.();
      } catch {
        // The exam remains governed by the server-side deadline and penalty.
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === "hidden") {
        pendingViolation.current = true;
        void recordViolation();
        return;
      }
      if (document.visibilityState === "visible" && pendingViolation.current) {
        pendingViolation.current = false;
        setCountdown(3);
        setWarningSession((current) => current + 1);
        setWarning(true);
      }
    }

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [attemptId, onViolation]);

  if (!warning) return null;
  return (
    <div className="modal-backdrop" role="alertdialog" aria-modal="true" aria-labelledby="violation-title">
      <section className="modal-card max-w-md text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-amber-100 text-2xl" aria-hidden="true">!</div>
        <h2 id="violation-title" className="mt-4 text-xl font-bold text-red-700">Peringatan Pelanggaran</h2>
        <p className="mt-3 text-sm leading-6 text-slate-700">
          Anda meninggalkan halaman ujian. Pelanggaran telah tercatat dan sisa waktu ujian dapat berkurang.
        </p>
        <p className="mt-4 text-sm font-bold text-slate-600" aria-live="polite">
          Modal tertutup dalam {countdown} detik
        </p>
      </section>
    </div>
  );
}
