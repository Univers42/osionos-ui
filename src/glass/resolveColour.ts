/** A computed colour as #rrggbb, or null when it is not opaque sRGB the glass renderer can take.
 *  Browsers serialise computed colours as rgb()/rgba(), and as color(srgb r g b [/ a]) when the
 *  value came from color-mix() or a wide-gamut space. */
export function computedToHex(computed: string): string | null {
  const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(computed.trim());
  const srgb = /^color\(srgb\s+([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)(?:\s*\/\s*([\d.]+%?))?\s*\)$/.exec(computed.trim());
  const match = rgb ?? srgb;
  if (!match) return null;
  const alpha = match[4] === undefined ? 1 : match[4].endsWith("%") ? Number.parseFloat(match[4]) / 100 : Number(match[4]);
  if (alpha < 0.999) return null;
  const scale = rgb ? 1 : 255;
  const channels = [match[1], match[2], match[3]].map((value) => Math.round(Math.min(255, Math.max(0, Number(value) * scale))));
  return `#${channels.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

/** Resolves CSS colours (var(), color-mix(), any syntax) where `host` sits, through probes all
 *  appended before any is read: one style recalculation for the lot, not one per colour. */
export function resolveColours(host: Element, values: readonly string[]): (string | null)[] {
  const probes = values.map((value) => {
    const probe = document.createElement("span");
    probe.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;background-color:${value}`;
    return probe;
  });
  host.append(...probes);
  const hexes = probes.map((probe) => computedToHex(getComputedStyle(probe).backgroundColor));
  for (const probe of probes) probe.remove();
  return hexes;
}
