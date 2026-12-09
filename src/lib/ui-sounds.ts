export type UiSound =
  | "blocked"
  | "button_hard"
  | "completed"
  | "panel_expand"
  | "success_blip"
  | "toggle"
  | "warning";

export const UI_SOUND_EVENT = "exam:ui-sound";

export function playUiSound(sound: UiSound): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<UiSound>(UI_SOUND_EVENT, { detail: sound }));
}
