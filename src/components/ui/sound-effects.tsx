"use client";

import { useEffect, useRef, useState } from "react";
import { Howl } from "howler";
import { UI_SOUND_EVENT, type UiSound } from "@/lib/ui-sounds";

const STORAGE_KEY = "exam-ui-sounds";
const SOUND_ASSETS: Record<UiSound, string> = {
  blocked: "/sounds/blocked.mp3",
  button_hard: "/sounds/button_hard.mp3",
  completed: "/sounds/completed.mp3",
  panel_expand: "/sounds/panel_expand.mp3",
  success_blip: "/sounds/success_blip.mp3",
  toggle: "/sounds/toggle.mp3",
  warning: "/sounds/warning.mp3",
};

export default function SoundEffects() {
  const [enabled, setEnabled] = useState(true);
  const enabledRef = useRef(true);
  const soundsRef = useRef<Record<UiSound, Howl> | null>(null);

  useEffect(() => {
    let saved: string | null = null;
    try { saved = window.localStorage.getItem(STORAGE_KEY); } catch { /* Use the session default when storage is blocked. */ }
    const initial = saved !== "off";
    setEnabled(initial);
    enabledRef.current = initial;
    soundsRef.current = {
      blocked: new Howl({ src: [SOUND_ASSETS.blocked], volume: 0.45, preload: true }),
      button_hard: new Howl({ src: [SOUND_ASSETS.button_hard], volume: 0.45, preload: true }),
      completed: new Howl({ src: [SOUND_ASSETS.completed], volume: 0.45, preload: true }),
      panel_expand: new Howl({ src: [SOUND_ASSETS.panel_expand], volume: 0.45, preload: true }),
      success_blip: new Howl({ src: [SOUND_ASSETS.success_blip], volume: 0.45, preload: true }),
      toggle: new Howl({ src: [SOUND_ASSETS.toggle], volume: 0.45, preload: true }),
      warning: new Howl({ src: [SOUND_ASSETS.warning], volume: 0.45, preload: true }),
    };

    let lastBlockedSoundAt = 0;
    function play(sound: UiSound) {
      if (!enabledRef.current) return;
      soundsRef.current?.[sound].play();
    }

    function playBlocked() {
      const now = Date.now();
      if (now - lastBlockedSoundAt < 300) return;
      lastBlockedSoundAt = now;
      play("blocked");
    }

    function onSoundRequest(event: Event) {
      const sound = (event as CustomEvent<UiSound>).detail;
      if (Object.hasOwn(SOUND_ASSETS, sound)) play(sound);
    }

    function onInvalid(event: Event) {
      const target = event.target;
      if (
        !(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) ||
        !target.required ||
        !target.validity.valueMissing
      ) return;
      const firstInvalid = target.form?.querySelector(":invalid");
      if (!target.form || firstInvalid === target) playBlocked();
    }

    function playClick(event: PointerEvent) {
      if (event.button !== 0) return;
      const target = event.target;
      if (!(target instanceof Element) || target.closest("[data-sound-toggle]")) return;
      const submitter = target.closest<HTMLButtonElement | HTMLInputElement>(
        "button:not([type]), button[type='submit'], input[type='submit']",
      );
      const form = submitter?.closest("form");
      if (form && !form.checkValidity()) return;
      const soundTarget = target.closest<HTMLElement>("[data-sound-effect]");
      const requestedSound = soundTarget?.dataset.soundEffect;
      if (requestedSound === "toggle" || requestedSound === "button_hard") {
        play(requestedSound);
        return;
      }
      if (target.closest("button, input[type='radio'], [role='button'], .answer-option")) {
        play("button_hard");
      }
    }

    window.addEventListener(UI_SOUND_EVENT, onSoundRequest);
    document.addEventListener("pointerdown", playClick, { capture: true });
    document.addEventListener("invalid", onInvalid, { capture: true });
    return () => {
      window.removeEventListener(UI_SOUND_EVENT, onSoundRequest);
      document.removeEventListener("pointerdown", playClick, { capture: true });
      document.removeEventListener("invalid", onInvalid, { capture: true });
      Object.values(soundsRef.current ?? {}).forEach((sound) => sound.unload());
      soundsRef.current = null;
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
