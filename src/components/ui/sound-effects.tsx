"use client";

import { useEffect, useRef, useState } from "react";

const STORAGE_KEY = "exam-ui-sounds";

export default function SoundEffects() {
  const [enabled, setEnabled] = useState(true);
  const enabledRef = useRef(true);
  const contextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    let saved: string | null = null;
    try { saved = window.localStorage.getItem(STORAGE_KEY); } catch { /* Use the session default when storage is blocked. */ }
    const initial = saved !== "off";
    setEnabled(initial);
    enabledRef.current = initial;

    function playClick(event: PointerEvent) {
      if (event.button !== 0) return;
      const target = event.target;
      if (!(target instanceof Element) || !target.closest("button, a, input[type='radio'], input[type='checkbox'], [role='button']")) return;
      if (!enabledRef.current || target.closest("[data-sound-toggle]")) return;
      try {
        const AudioContextClass = window.AudioContext;
        if (!AudioContextClass) return;
        const context = contextRef.current ?? new AudioContextClass();
        contextRef.current = context;
        if (context.state === "suspended") void context.resume();
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const now = context.currentTime;
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(690, now);
        oscillator.frequency.exponentialRampToValueAtTime(520, now + 0.035);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.022, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(now);
        oscillator.stop(now + 0.06);
      } catch {
        // Sound is decorative; interaction should keep working if audio is unavailable.
      }
    }
    document.addEventListener("pointerdown", playClick, { capture: true });
    return () => {
      document.removeEventListener("pointerdown", playClick, { capture: true });
      void contextRef.current?.close();
      contextRef.current = null;
    };
  }, []);

  function toggle() {
    const next = !enabledRef.current;
    enabledRef.current = next;
    setEnabled(next);
    try { window.localStorage.setItem(STORAGE_KEY, next ? "on" : "off"); } catch { /* Keep the in-memory preference for this page. */ }
  }

  return <button type="button" className="sound-toggle" data-sound-toggle aria-pressed={enabled} onClick={toggle} aria-label={`Efek suara ${enabled ? "aktif" : "nonaktif"}`} title={`Efek suara ${enabled ? "aktif" : "nonaktif"}`}>
    <span aria-hidden="true">{enabled ? "◖))" : "◖×"}</span><span className="sound-toggle-label">Suara {enabled ? "aktif" : "mati"}</span>
  </button>;
}
