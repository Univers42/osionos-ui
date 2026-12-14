import React from "react";

import { GlassBodySlot, type GlassBodyProps } from "../atoms/glassBodySlot";
import GlassBody from "./GlassBody";
import { useGlassControlsRefract } from "./glassMaterial";

const renderGlassBody = (props: GlassBodyProps) => <GlassBody {...props} />;

/**
 * Hands every Button under it a glass body while the owner's Appearance asks for refracting
 * controls and the material may paint (ruling "glass kit 2", G2-21: the ask is off by default).
 * The moment either stops being true the slot empties and every Button is a CSS one again.
 */
export function GlassBodyProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const refract = useGlassControlsRefract();
  return <GlassBodySlot.Provider value={refract ? renderGlassBody : null}>{children}</GlassBodySlot.Provider>;
}
