"use client";

import { useEffect } from "react";

export default function Toast({ message, onDismiss, tone = "info" }: { message: string; onDismiss?: () => void; tone?: "info" | "success" | "error" }) {
  useEffect(() => {
    if (!message || !onDismiss) return;
    const timer = window.setTimeout(onDismiss, 5000);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);
  if (!message) return null;
  const toneClass = tone === "success" ? "status-success" : tone === "error" ? "status-error" : "status-info";
  return <div className="toast-region" role={tone === "error" ? "alert" : "status"} aria-live="polite">
    <div className={`flex items-start justify-between gap-3 shadow-lg ${toneClass} status-box`}>
      <span>{message}</span>
      {onDismiss && <button type="button" aria-label="Tutup notifikasi" onClick={onDismiss}>✕</button>}
    </div>
  </div>;
}
