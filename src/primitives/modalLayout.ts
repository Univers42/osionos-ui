// The class strings a Modal renders, pure so that the defaults are pinned
// byte-for-byte by a test: every existing Modal must render exactly as before
// the opt-in `placement` and `panelClassName` props were added.

export const SIZE_CLASS = {
  sm: "max-w-md",
  md: "max-w-2xl",
  lg: "max-w-4xl",
  xl: "max-w-6xl",
  full: "h-[calc(100vh-32px)] max-w-[calc(100vw-32px)]",
} as const;

export type ModalSize = keyof typeof SIZE_CLASS;

/** "top" anchors the panel 18vh from the top, so its first row stays put while content below it grows. */
export type ModalPlacement = "center" | "top";

export function modalOverlayClass(placement: ModalPlacement = "center"): string {
  const align = placement === "top" ? "items-start" : "items-center";
  const padding = placement === "top" ? "px-4 pt-[18vh] pb-6" : "px-4 py-6";
  return `fixed inset-0 z-[var(--osio-z-modal)] flex ${align} justify-center bg-[var(--osio-overlay)] ${padding} animate-[osio-overlay-in_var(--osio-dur-base)_var(--osio-ease-standard)]`;
}

/** `panelClassName`, when given, replaces the size width and the entry animation; the surface stays. */
export function modalPanelClass(size: ModalSize, panelClassName?: string): string {
  const sizing = panelClassName ?? `animate-[osio-modal-in_var(--osio-dur-base)_var(--osio-ease-emphasized)] ${SIZE_CLASS[size]}`;
  return `w-full overflow-hidden rounded-[var(--osio-overlay-radius)] border border-[var(--osio-overlay-border)] bg-[var(--osio-overlay-bg)] shadow-[var(--osio-e4)] outline-none ${sizing}`;
}
