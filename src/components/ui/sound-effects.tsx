"use client";

import { useEffect, useRef, useState } from "react";
import { Howl } from "howler";
import { UI_SOUND_EVENT, type UiSound } from "@/lib/ui-sounds";

const STORAGE_KEY = "exam-ui-sounds";
const SOUND_ASSETS: Record<UiSound, string> = {
  button_hard: "/sounds/button_hard.mp3",
  panel_expand: "/sounds/panel_expand.mp3",
  success_blip: "/sounds/success_blip.mp3",
  toggle: "/sounds/toggle.mp3",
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
      button_hard: new Howl({ src: [SOUND_ASSETS.button_hard], volume: 0.45, preload: true }),
      panel_expand: new Howl({ src: [SOUND_ASSETS.panel_expand], volume: 0.45, preload: true }),
      success_blip: new Howl({ src: [SOUND_ASSETS.success_blip], volume: 0.45, preload: true }),
      toggle: new Howl({ src: [SOUND_ASSETS.toggle], volume: 0.45, preload: true }),
    };

    function play(sound: UiSound) {
      if (!enabledRef.current) return;
      soundsRef.current?.[sound].play();
    }

    function onSoundRequest(event: Event) {
      const sound = (event as CustomEvent<UiSound>).detail;
      if (Object.hasOwn(SOUND_ASSETS, sound)) play(sound);
    }

    function playClick(event: PointerEvent) {
      if (event.button !== 0) return;
      const target = event.target;
      if (!(target instanceof Element) || target.closest("[data-sound-toggle]")) return;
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
    return () => {
      window.removeEventListener(UI_SOUND_EVENT, onSoundRequest);
      document.removeEventListener("pointerdown", playClick, { capture: true });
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
