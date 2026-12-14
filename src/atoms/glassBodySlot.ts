import { createContext, type ReactNode } from "react";

export interface GlassBodyProps {
  /** `tinted`: glass in the host's own fill colour. `clear`: glass that bends the page behind it. */
  material: "tinted" | "clear";
  /** The host is disabled: it keeps its CSS body. */
  disabled?: boolean;
}

/**
 * Renders the glass body a Button puts first among its children; null, the default, keeps the
 * Button's CSS body. The app fills it (glass/GlassBodyProvider). It lives outside glass/ because
 * the desktop files frame bundles Button and must never reach the glass renderers
 * (vite.editor.config.ts, ruling S-14).
 */
export const GlassBodySlot = createContext<((props: GlassBodyProps) => ReactNode) | null>(null);
