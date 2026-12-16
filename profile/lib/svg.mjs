// Shared SVG pieces: the card shell, the palette, and the embedded font.
//
// One rule from GitHub shapes everything here: a README image cannot load an
// outside file, so the font travels inside each card as base64. The cards are
// still, by choice - nothing moves, so nothing competes with the words.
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
 * the palette and never in the geometry.
 */
export function card({ w, h, theme, css, body, title }) {
    const t = THEMES[theme];
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}" font-family="JBM, 'JetBrains Mono', ui-monospace, monospace">
<title>${esc(title)}</title>
<style>
${css}
.card-bg{fill:${t.card};stroke:${t.border};stroke-width:2}
text{fill:${t.text};dominant-baseline:middle}
.dim{fill:${t.dim}}
</style>
<rect class="card-bg" x="1" y="1" width="${w - 2}" height="${h - 2}" rx="18"/>
${body}
</svg>
`;
}

/** A rounded block. The corner radius follows the SHORTER side, so a wide,
 *  short block stays a block instead of collapsing into a pill. */
export const block = (x, y, w, h, fill) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${(Math.min(w, h) * 0.26).toFixed(2)}" fill="${fill}"/>`;

/** A contribution square, the unit the whole profile is made of. */
export const sq = (x, y, size, fill) => block(x, y, size, size, fill);

/** A line of monospace text. */
export const line = (x, y, s, { size = 16, fill, cls = "dim", weight = 400, anchor = "start" } = {}) =>
    `<text class="${cls}" x="${x}" y="${y}" font-size="${size}" font-weight="${weight}"${fill ? ` fill="${fill}"` : ""} text-anchor="${anchor}">${esc(s)}</text>`;

/** The small label the spec requires whenever a card is showing invented numbers. */
export const sampleTag = (w, theme) =>
    `<g opacity=".9">
  <rect x="${w - 112}" y="16" width="92" height="22" rx="11" fill="${THEMES[theme].grid}" stroke="${THEMES[theme].border}"/>
  <text x="${w - 66}" y="28" font-size="11" text-anchor="middle" class="dim">Sample data</text>
</g>`;
