"use client";

import { useEffect, type ReactNode } from "react";

export default function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open, onClose]);
  if (!open) return null;
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <header className="flex items-center justify-between gap-4">
        <h2 id="modal-title" className="text-xl font-bold">{title}</h2>
        <button type="button" className="rounded-md px-3 py-2 text-slate-600 hover:bg-slate-100" onClick={onClose} aria-label="Tutup dialog">✕</button>
      </header>
      <div className="mt-4">{children}</div>
    </section>
  </div>;
}
