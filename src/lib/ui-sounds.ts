export type UiSound =
  | "button_hard"
  | "panel_expand"
  | "success_blip"
  | "toggle";

export const UI_SOUND_EVENT = "exam:ui-sound";

export function playUiSound(sound: UiSound): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<UiSound>(UI_SOUND_EVENT, { detail: sound }));
}
