import React, { Suspense, useLayoutEffect, useRef, useState } from "react";

import { useGlassControlsRefract, useGlassSmallLens } from "../glass/glassMaterial";

// The Liquid Glass slider is its own chunk, fetched the first time a slider shows with Refracting
// asked. A chunk that fails to load paints nothing, and the CSS slider stays.
const GlassSliderPaint = React.lazy(() => import("../glass/GlassSliderPaint").catch(() => ({ default: () => null })));

type NativeRangeProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange" | "min" | "max" | "step">;

export interface RangeInputProps extends NativeRangeProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onValueChange: (value: number) => void;
}

/** The input's own box, kept up to date: the glass paints over exactly that. */
function useBox(ref: React.RefObject<HTMLElement | null>, active: boolean): { width: number; height: number } | null {
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!active || !element) return undefined;
    const read = () => {
      const { width, height } = element.getBoundingClientRect();
      setBox((was) => (was?.width === width && was.height === height ? was : { width, height }));
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, active]);
  return active ? box : null;
}

/**
 * A native `<input type="range">`. Under the Liquid Glass material with Refracting asked, the
 * liquid-glass library's slider is painted under it (glass/GlassSliderPaint.tsx) and the input's
 * own track and thumb turn transparent once the glass is on screen; the input still takes every
 * pointer and key, holds the value and carries the label (ruling "glass kit 3", G3-14).
 */
export const RangeInput: React.FC<RangeInputProps> = ({ value, min, max, step = 1, onValueChange, className, ...rest }) => {
  const input = useRef<HTMLInputElement>(null);
  const glass = useGlassControlsRefract();
  const smallLens = useGlassSmallLens();
  const box = useBox(input, glass);
  const range = (
    <input
      ref={input}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(event) => onValueChange(Number(event.target.value))}
      className={className}
      {...rest}
    />
  );
  if (!glass) return range;
  const fraction = max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;
  return (
    <span data-glass-range="" className="relative isolate inline-flex items-center">
      {range}
      {box && box.width > 0 ? (
        <Suspense fallback={null}>
          <GlassSliderPaint fraction={fraction} width={box.width} height={box.height} smallLens={smallLens} />
        </Suspense>
      ) : null}
    </span>
  );
};
