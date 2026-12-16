// Shared SVG pieces: the card shell, the palette, and the embedded font.
//
// Two rules from GitHub shape everything here. A README image cannot run
// JavaScript, so every animation is a CSS keyframe inside the SVG; and it
// cannot load an outside file, so the font travels inside each card as base64.
import subsetFont from "subset-font";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const ASSETS = join(HERE, "..", "assets");

export const THEMES = {
    light: {
        card: "#FBF3EC",
        border: "#EAD3CC",
        text: "#1E0B0C",
        dim: "#7A5E5A",
        grid: "#F1E2DD",
    },
    dark: {
        card: "#140A0B",
        border: "#2E1A1C",
        text: "#FBF3EC",
        dim: "#A98F8B",
        grid: "#24100F",
    },
};

export const FULL = 1280;
export const HALF = 630;
export const QUARTER = 304;

export const esc = (s) =>
    String(s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

// JetBrains Mono advances 600/1000 of the em, so a monospace run is exact
// arithmetic rather than a guess. Every width in the cards comes from this.
export const CH = 0.6;
export const textWidth = (s, size) => s.length * size * CH;

const fontCache = new Map();

/**
 * The @font-face block for one card, carrying only the characters that card
 * draws. Subsetting is what keeps a card tens of kilobytes instead of a
 * third of a megabyte: GitHub fetches every card on every profile view.
 */
export async function fontFace(chars, weight = "regular") {
    const wanted = [...new Set([...chars])].sort().join("");
    const key = `${weight}:${wanted}`;
    if (fontCache.has(key)) return fontCache.get(key);

    const file = weight === "bold" ? "JetBrainsMono-Bold.ttf" : "JetBrainsMono-Regular.ttf";
    const buf = await readFile(join(ASSETS, file));
    const subset = await subsetFont(buf, wanted, { targetFormat: "woff2" });
    const css =
        `@font-face{font-family:'JBM';font-style:normal;` +
        `font-weight:${weight === "bold" ? 700 : 400};` +
        `src:url(data:font/woff2;charset=utf-8;base64,${subset.toString("base64")}) format('woff2');}`;
    fontCache.set(key, css);
    return css;
}

/**
 * Every card is built from the same shell, so light and dark differ only in
 * the palette and never in the geometry. `cycle` is the loop length: the spec
 * asks for 10-14 seconds, long enough that a card is readable most of the time.
 */
export function card({ w, h, theme, css, body, title, cycle = 12 }) {
    const t = THEMES[theme];
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}" font-family="JBM, 'JetBrains Mono', ui-monospace, monospace">
<title>${esc(title)}</title>
<style>
${css}
.card-bg{fill:${t.card};stroke:${t.border};stroke-width:2}
text{fill:${t.text};dominant-baseline:middle}
.dim{fill:${t.dim}}
:root{--cycle:${cycle}s}
/* Anyone who has asked their system for less movement gets the finished
   card: everything visible, nothing animating. */
@media (prefers-reduced-motion: reduce){
  *{animation:none !important;opacity:1 !important;transform:none !important}
  .rest-hidden{display:none !important}
}
</style>
<rect class="card-bg" x="1" y="1" width="${w - 2}" height="${h - 2}" rx="18"/>
${body}
</svg>
`;
}

/**
 * The one animation every card shares: a square pops in, holds while the card
 * is readable, then clears so the build can be watched again. Per-square delay
 * is what makes it read as drawing rather than appearing.
 */
export const POP_KEYFRAMES = `
@keyframes pop{
  0%{opacity:0;transform:scale(.3)}
  3%{opacity:1;transform:scale(1.18)}
  5%{opacity:1;transform:scale(1)}
  74%{opacity:1;transform:scale(1)}
  80%{opacity:0;transform:scale(.3)}
  100%{opacity:0;transform:scale(.3)}
}
@keyframes fade{
  0%{opacity:0}
  6%{opacity:1}
  74%{opacity:1}
  80%{opacity:0}
  100%{opacity:0}
}
@keyframes grow{
  0%{transform:scaleY(0)}
  10%{transform:scaleY(1)}
  74%{transform:scaleY(1)}
  80%{transform:scaleY(0)}
  100%{transform:scaleY(0)}
}
.pop{animation:pop var(--cycle) ease-out infinite backwards;transform-box:fill-box;transform-origin:center}
.fade{animation:fade var(--cycle) ease-out infinite backwards}
/* The backwards fill is load-bearing. Without it an element with a delay
   shows its ordinary style until the delay runs out, so every square in the
   card appeared at once and only then began to pop - the staggered build was
   invisible. With it, frame zero applies during the wait. */
/* Where the animation never runs - an old renderer, a reader that strips CSS -
   the plain style of every element above is already the finished card. The one
   exception is marked .rest-hidden, which is only ever on screen mid-build. */
.rest-hidden{opacity:0}
`;

/** A rounded block. The corner radius follows the SHORTER side, so a wide,
 *  short block stays a block instead of collapsing into a pill. */
export const block = (x, y, w, h, fill, delay, cls = "pop") =>
    `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${(Math.min(w, h) * 0.26).toFixed(2)}" fill="${fill}" style="animation-delay:${delay.toFixed(2)}s"/>`;

/** A contribution square, the unit the whole profile is made of. */
export const sq = (x, y, size, fill, delay, cls = "pop") =>
    block(x, y, size, size, fill, delay, cls);

/** A line of monospace text that fades in with the squares around it. */
export const line = (x, y, s, { size = 16, fill, cls = "dim", delay = 0, weight = 400, anchor = "start" } = {}) =>
    `<text class="fade ${cls}" x="${x}" y="${y}" font-size="${size}" font-weight="${weight}"${fill ? ` fill="${fill}"` : ""} text-anchor="${anchor}" style="animation-delay:${delay.toFixed(2)}s">${esc(s)}</text>`;

/** The small label the spec requires whenever a card is showing invented numbers. */
export const sampleTag = (w, theme) =>
    `<g class="fade" style="animation-delay:.5s" opacity=".9">
  <rect x="${w - 112}" y="16" width="92" height="22" rx="11" fill="${THEMES[theme].grid}" stroke="${THEMES[theme].border}"/>
  <text x="${w - 66}" y="28" font-size="11" text-anchor="middle" class="dim">Sample data</text>
</g>`;
