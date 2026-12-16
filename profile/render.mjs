// Draws every card into profile/cards/ (light and dark) and writes README.md.
//
//   node profile/render.mjs
//
// Nothing here is fetched: it reads profile/config.json for the words and
// profile/data/github.json for the numbers. With no data file it falls back to
// sample numbers and marks every card that uses one.
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import {
    THEMES, FULL, HALF, QUARTER, esc, CH, textWidth,
    fontFace, card, POP_KEYFRAMES, sq, block, line, sampleTag,
} from "./lib/svg.mjs";
import { layout as pixelLayout, supported as pixelSupported } from "./lib/pixelfont.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const CARDS = join(HERE, "cards");
const ROOT = join(HERE, "..");
const THEME_NAMES = ["light", "dark"];

const cfg = JSON.parse(await readFile(join(HERE, "config.json"), "utf8"));

// ---------------------------------------------------------------- the numbers

const SAMPLE = {
    sample: true,
    commits: 847, pullRequests: 63, issues: 41, stars: 17, repos: 24,
    contributions: 1206, current: 9, longest: 38,
    longestFrom: "2026-03-04", longestTo: "2026-04-10",
    languages: [
        { name: "Python", pct: 46.2 }, { name: "Jupyter Notebook", pct: 31.5 },
        { name: "C++", pct: 9.4 }, { name: "Shell", pct: 5.1 },
        { name: "SQL", pct: 4.3 }, { name: "Other", pct: 3.5 },
    ],
    calendar: null,
};

let data = SAMPLE;
const dataFile = join(HERE, "data", "github.json");
if (existsSync(dataFile)) {
    data = JSON.parse(await readFile(dataFile, "utf8"));
    console.log(`Using fetched numbers from ${data.fetchedAt}.`);
} else {
    console.log("No profile/data/github.json, so the cards carry sample numbers.");
}
const IS_SAMPLE = data.sample !== false;

// A calendar to draw even before the first fetch: deterministic, so the card
// does not change shape on every render, and clearly labelled as sample.
function sampleCalendar() {
    const out = [];
    const end = new Date();
    let seed = 20261216;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let i = 364; i >= 0; i--) {
        const d = new Date(end);
        d.setDate(end.getDate() - i);
        const weekday = d.getDay();
        const base = weekday === 0 || weekday === 6 ? 0.45 : 1;
        const r = rnd() * base;
        out.push({
            date: d.toISOString().slice(0, 10),
            contributionCount: r < 0.28 ? 0 : Math.round(r * 11),
        });
    }
    return out;
}
const calendar = data.calendar && data.calendar.length ? data.calendar : sampleCalendar();

// ------------------------------------------------------------------- palettes

/** The five accent stops, spread to seven so a face has shading to work with. */
function ramp(theme, steps = 7) {
    const stops = cfg.accent[theme];
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const out = [];
    for (let i = 0; i < steps; i++) {
        const t = (i / (steps - 1)) * (stops.length - 1);
        const a = hex(stops[Math.floor(t)]);
        const b = hex(stops[Math.min(stops.length - 1, Math.ceil(t))]);
        const f = t - Math.floor(t);
        const c = a.map((v, k) => Math.round(v + (b[k] - v) * f));
        out.push("#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""));
    }
    return out;
}

/** Contribution-graph colours: index 0 is an empty day. */
const level = (theme, count) => {
    const s = cfg.accent[theme];
    if (!count) return s[0];
    if (count < 3) return s[1];
    if (count < 6) return s[2];
    if (count < 10) return s[3];
    return s[4];
};

// ---------------------------------------------------------------------- icons

const iconKey = (slug) =>
    "si" + slug.replace(/[^a-z0-9]/gi, "").replace(/^./, (c) => c.toUpperCase());

/**
 * A logo for one tool. simple-icons covers most of them; the spec asks for a
 * simple line icon where it does not, which is why LangGraph and the mail
 * button are drawn here rather than left blank.
 */
function logo(slug, size, colour) {
    const icon = simpleIcons[iconKey(slug)];
    if (icon) {
        return `<svg x="0" y="0" width="${size}" height="${size}" viewBox="0 0 24 24"><path d="${icon.path}" fill="${colour}"/></svg>`;
    }
    const s = (n) => (n * size) / 24;
    if (slug === "email") {
        return `<g fill="none" stroke="${colour}" stroke-width="${s(1.8)}" stroke-linejoin="round">
      <rect x="${s(2.5)}" y="${s(5)}" width="${s(19)}" height="${s(14)}" rx="${s(2)}"/>
      <path d="M${s(3)} ${s(7)}L${s(12)} ${s(13.5)}L${s(21)} ${s(7)}"/></g>`;
    }
    // The generic fallback: three nodes and the edges between them, which reads
    // as "a graph" and suits anything orchestration-shaped.
    return `<g fill="none" stroke="${colour}" stroke-width="${s(1.8)}" stroke-linecap="round">
    <path d="M${s(7)} ${s(7)}L${s(17)} ${s(7)}M${s(7)} ${s(7)}L${s(12)} ${s(17)}M${s(17)} ${s(7)}L${s(12)} ${s(17)}"/>
    <circle cx="${s(7)}" cy="${s(7)}" r="${s(2.6)}" fill="${colour}" stroke="none"/>
    <circle cx="${s(17)}" cy="${s(7)}" r="${s(2.6)}" fill="${colour}" stroke="none"/>
    <circle cx="${s(12)}" cy="${s(17)}" r="${s(2.6)}" fill="${colour}" stroke="none"/></g>`;
}

const lumOf = (n) => ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000;

/**
 * A brand colour the reader can actually see on this card.
 *
 * Two different problems, so two different answers. A greyscale mark - Ollama
 * and Anthropic are both near-black - has no hue worth keeping, so it becomes
 * the card's own text colour and stays crisp. A coloured mark that is merely
 * too dark, like OpenAI's indigo, is scaled up in brightness instead: that
 * clears the floor while keeping the hue the logo is recognised by. Mixing
 * toward white, which was the first attempt, turned both of them to mud.
 */
const iconColour = (slug, theme) => {
    const icon = simpleIcons[iconKey(slug)];
    if (!icon) return THEMES[theme].text;
    const n = parseInt(icon.hex, 16);
    const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    const hi = Math.max(...rgb), lo = Math.min(...rgb);
    const sat = hi === 0 ? 0 : (hi - lo) / hi;
    if (sat < 0.12) return THEMES[theme].text;

    const lum = lumOf(n);
    const floor = 92, ceil = 175;
    let k = 1;
    if (theme === "dark" && lum < floor) k = floor / Math.max(1, lum);
    if (theme === "light" && lum > ceil) k = ceil / lum;
    const out = rgb.map((v) => Math.min(255, Math.round(v * k)));
    return "#" + out.map((v) => v.toString(16).padStart(2, "0")).join("");
};

// --------------------------------------------------------------- 1. the header

const avatarCache = new Map();

/**
 * The photo as a 40x40 grid: one square per pixel, seven accent shades.
 *
 * Two things decide whether a face survives being reduced to 1,600 squares.
 *
 * The backdrop has to go, or the head is a rectangle. It is found as the
 * brightest few percent of the image rather than assumed to be white, so a
 * grey studio background works as well as a cut-out.
 *
 * And the ink has to follow the theme. Painting the dark parts of a photo in
 * a bright accent on a dark card produces a negative - a glowing helmet of
 * hair around a hollow face. So on the dark card the BRIGHT parts are inked,
 * which keeps the original light and shade; on the cream card the dark parts
 * are, which is what a drawing does. Both were rendered before choosing.
 */
async function avatarGrid(theme, gridN = 40) {
    if (avatarCache.has(theme)) return avatarCache.get(theme);
    const file = join(HERE, cfg.avatar.file);
    let img = sharp(file).flatten({ background: "#ffffff" });
    if (cfg.avatar.crop) img = img.extract(cfg.avatar.crop);
    const { data: px } = await img
        .resize(gridN, gridN, { fit: "fill", kernel: "lanczos3" })
        .removeAlpha().raw().toBuffer({ resolveWithObject: true });

    const lum = [];
    for (let i = 0; i < gridN * gridN; i++) {
        const o = i * 3;
        lum.push((px[o] * 299 + px[o + 1] * 587 + px[o + 2] * 114) / 1000);
    }
    const pct = (xs, p) => {
        const sorted = [...xs].sort((a, b) => a - b);
        return sorted[Math.max(0, Math.min(sorted.length - 1, Math.round((p / 100) * (sorted.length - 1))))];
    };

    const backdrop = pct(lum, 97) - 12;
    const subject = lum.filter((v) => v <= backdrop);
    // A face with no backdrop at all (a tight crop) still has to render.
    const lo = pct(subject.length ? subject : lum, 2);
    const hi = pct(subject.length ? subject : lum, 98);
    const span = hi - lo || 1;

    const shades = ramp(theme, 7);
    const cells = lum.map((v, i) => {
        const col = i % gridN, row = Math.floor(i / gridN);
        if (v > backdrop) return { col, row, shade: 0 };
        const t = Math.max(0, Math.min(1, (v - lo) / span));
        // Skin sits in a narrow bright band, so on the cream card the inverted
        // ink lands almost entirely in the two palest shades and the face goes
        // ghostly. The gamma lifts those midtones into the visible part of the
        // ramp; the dark card needs less of it because its ink is not inverted.
        const raw = theme === "dark" ? t : 1 - t;
        const ink = Math.pow(raw, theme === "dark" ? 0.85 : 0.6);
        // Shades 1..6, never 0: a lit forehead on the cream card would take no
        // ink at all and punch a hole through the middle of the face. Shade 0
        // is reserved for the backdrop, so the head keeps a full silhouette.
        return { col, row, shade: 1 + Math.round(ink * 5) };
    });
    avatarCache.set(theme, { cells, shades, gridN });
    return avatarCache.get(theme);
}

async function headerCard(theme) {
    const t = THEMES[theme];
    const W = FULL, H = 420;
    const { cells, shades, gridN } = await avatarGrid(theme);

    const cell = 7, gapPx = 1.4, step = cell + gapPx;
    const ax = 56, ay = (H - gridN * step) / 2 + 6;
    const face = cells
        // Shade 0 is the backdrop and the tones nearest the card: leaving it
        // out is what makes the head read as a head, not a filled rectangle.
        .filter((c) => c.shade > 0)
        .map((c) => {
            const d = 0.4 + (c.row / gridN) * 1.5 + (c.col / gridN) * 0.5;
            return sq(ax + c.col * step, ay + c.row * step, cell, shades[c.shade], d);
        })
        .join("");

    const name = (cfg.headerName || cfg.username).slice(0, 8);
    if (!pixelSupported(name)) throw new Error(`headerName has a character the pixel font lacks: ${name}`);
    const grid = pixelLayout(name);
    const nx = ax + gridN * step + 64;
    const nSize = Math.min(26, Math.floor((W - nx - 56) / grid.cols) - 3);
    const nStep = nSize + 4;
    const ny = ay + 14;

    // The name starts as a random contribution graph and the right squares then
    // light up: two layers, the noise fading out as the letters come in.
    let seed = 7;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const noise = [];
    const letters = [];
    for (const c of grid.cells) {
        const x = nx + c.col * nStep, y = ny + c.row * nStep;
        const r = rnd();
        noise.push(
            `<rect class="noise rest-hidden" x="${x}" y="${y}" width="${nSize}" height="${nSize}" rx="${(nSize * 0.26).toFixed(1)}" fill="${cfg.accent[theme][r < 0.55 ? 1 : 2]}" style="animation-delay:${(c.col * 0.012).toFixed(3)}s"/>`
        );
        if (c.on) {
            letters.push(
                `<rect class="letter" x="${x}" y="${y}" width="${nSize}" height="${nSize}" rx="${(nSize * 0.26).toFixed(1)}" fill="${cfg.accent[theme][4]}" style="animation-delay:${(1.1 + c.col * 0.055).toFixed(3)}s"/>`
            );
        }
    }

    const roleY = ny + grid.rows * nStep + 38;
    const chars = `${cfg.role}${cfg.location}·`;
    const css = `${await fontFace(chars)}
${POP_KEYFRAMES}
@keyframes noiseOut{0%{opacity:0}4%{opacity:.85}22%{opacity:.85}30%{opacity:0}100%{opacity:0}}
@keyframes letterIn{0%{opacity:0;transform:scale(.4)}2%{opacity:1;transform:scale(1.15)}4%{transform:scale(1)}74%{opacity:1}80%{opacity:0}100%{opacity:0}}
.noise{animation:noiseOut var(--cycle) ease-out infinite backwards}
.letter{animation:letterIn var(--cycle) ease-out infinite backwards;transform-box:fill-box;transform-origin:center}`;

    return card({
        w: W, h: H, theme, css, cycle: 13,
        title: `${cfg.fullName} - ${cfg.role}`,
        body: `<g>${face}</g><g>${noise.join("")}</g><g>${letters.join("")}</g>
${line(nx + 2, roleY, cfg.role, { size: 19, cls: "", delay: 2.4 })}
${line(nx + 2, roleY + 30, cfg.location, { size: 15, delay: 2.7 })}`,
    });
}

// ----------------------------------------------------------------- 2. about me

/**
 * A short hash for a git log line. It is derived from the line's own text, so
 * it is stable between renders and changes when the line does - which is what
 * a commit hash does.
 */
function fauxHash(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, "0").slice(0, 7);
}

async function aboutCard(theme) {
    const t = THEMES[theme];
    const W = FULL, H = 86 + cfg.about.length * 64;
    const accent = cfg.accent[theme];
    const today = new Date();

    const rows = cfg.about.map((a, i) => {
        const y = 92 + i * 64;
        const date = new Date(today);
        date.setMonth(today.getMonth() - i * 3);
        const stamp = date.toISOString().slice(0, 10);
        const hash = fauxHash(`${a.label}${a.text}${stamp}`);
        const d = 0.6 + i * 0.5;
        const head = i === 0 ? "  (HEAD -> main)" : "";
        return `${sq(44, y - 9, 18, accent[4], d)}
${line(78, y, hash, { size: 15, fill: accent[theme === "dark" ? 4 : 3], cls: "", delay: d + 0.08 })}
${line(78 + textWidth(hash, 15) + 14, y, `(${a.label})${head}`, { size: 15, delay: d + 0.14 })}
${line(78, y + 24, a.text, { size: 16, cls: "", delay: d + 0.22 })}`;
    }).join("\n");

    const branchH = (cfg.about.length - 1) * 64;
    const chars = cfg.about.map((a) => a.label + a.text).join("") +
        "0123456789abcdef()-> HEADmaingitlog--graph";
    const css = `${await fontFace(chars)}
${POP_KEYFRAMES}
@keyframes draw{0%{height:0}6%{height:0}26%{height:var(--h)}74%{height:var(--h)}80%{height:0}100%{height:0}}
.branch{animation:draw var(--cycle) ease-out infinite backwards}`;

    return card({
        w: W, h: H, theme, css, cycle: 12,
        title: `About ${cfg.fullName}, written as a git log`,
        body: `${line(44, 44, "git log --graph --oneline", { size: 15, delay: 0.1 })}
<rect class="branch" x="51" y="92" width="4" height="${branchH}" rx="2" fill="${accent[3]}" style="--h:${branchH}px;animation-delay:.5s"/>
${rows}`,
    });
}

// -------------------------------------------------------------------- 3. stack

async function stackCard(theme) {
    const t = THEMES[theme];
    const perRow = 8;
    const tools = cfg.stack.slice(0, 16);
    const rows = Math.ceil(tools.length / perRow);
    const pad = 44, gapT = 14;
    const tileW = Math.floor((FULL - pad * 2 - gapT * (perRow - 1)) / perRow);
    const tileH = 104;
    const W = FULL, H = 92 + rows * (tileH + gapT) - gapT + 16;

    const tiles = tools.map((tool, i) => {
        const col = i % perRow, row = Math.floor(i / perRow);
        const x = pad + col * (tileW + gapT);
        const y = 80 + row * (tileH + gapT);
        const d = 0.5 + i * 0.14;
        const colour = iconColour(tool.slug, theme);
        const size = 34;
        return `<g class="flip" style="animation-delay:${d.toFixed(2)}s">
  <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="14" fill="${t.grid}" stroke="${t.border}"/>
  <g transform="translate(${x + (tileW - size) / 2} ${y + 26})">${logo(tool.slug, size, colour)}</g>
  <text x="${x + tileW / 2}" y="${y + 82}" font-size="12" text-anchor="middle" class="dim">${esc(tool.name)}</text>
</g>`;
    }).join("\n");

    const chars = tools.map((x) => x.name).join("") + "Stack";
    const css = `${await fontFace(chars)}
@keyframes flip{
  0%{opacity:0;transform:rotateY(90deg)}
  4%{opacity:1;transform:rotateY(0)}
  74%{opacity:1;transform:rotateY(0)}
  80%{opacity:0;transform:rotateY(90deg)}
  100%{opacity:0;transform:rotateY(90deg)}
}
@keyframes fade{0%{opacity:0}6%{opacity:1}74%{opacity:1}80%{opacity:0}100%{opacity:0}}
.fade{animation:fade var(--cycle) ease-out infinite backwards}
.flip{animation:flip var(--cycle) ease-out infinite backwards;transform-box:fill-box;transform-origin:center}`;

    return card({
        w: W, h: H, theme, css, cycle: 13,
        title: "The tools I build with",
        body: `${line(pad, 44, "Stack", { size: 18, cls: "", delay: 0.1 })}\n${tiles}`,
    });
}

// ------------------------------------------------------- 4. stats, 5. languages

async function statsCard(theme) {
    const t = THEMES[theme];
    const accent = cfg.accent[theme];
    const W = HALF, H = 330;
    const items = [
        ["commits", data.commits], ["PRs", data.pullRequests],
        ["issues", data.issues], ["stars", data.stars], ["repos", data.repos],
    ];
    // A log scale, because commits outnumber repos by two orders of magnitude
    // and a linear tower would leave four of the five flat on the floor.
    const maxLog = Math.max(...items.map(([, v]) => Math.log10(Math.max(1, v))));
    const baseY = 268, maxH = 150, colW = 64, gapC = 28;
    const startX = (W - (items.length * colW + (items.length - 1) * gapC)) / 2;

    const towers = items.map(([label, value], i) => {
        const x = startX + i * (colW + gapC);
        const h = Math.max(14, (Math.log10(Math.max(1, value)) / maxLog) * maxH);
        const blocks = Math.max(1, Math.round(h / 14));
        const bh = 11;
        const stack = Array.from({ length: blocks }, (_, b) => {
            const by = baseY - (b + 1) * (bh + 3);
            const shade = accent[Math.min(4, 1 + Math.floor((b / blocks) * 4))];
            return block(x, by, colW, bh, shade, 0.5 + i * 0.22 + b * 0.06);
        }).join("");
        const topY = baseY - blocks * (bh + 3) - 16;
        return `${stack}
${line(x + colW / 2, topY, String(value), { size: 17, cls: "", delay: 0.9 + i * 0.22, anchor: "middle" })}
${line(x + colW / 2, baseY + 22, label, { size: 12, delay: 0.6 + i * 0.22, anchor: "middle" })}`;
    }).join("\n");

    const chars = items.map(([l, v]) => l + v).join("") + "Statslast 12 months";
    const css = `${await fontFace(chars)}\n${POP_KEYFRAMES}`;
    return card({
        w: W, h: H, theme, css, cycle: 12,
        title: "Commits, pull requests, issues, stars and repositories",
        body: `${line(40, 42, "Stats", { size: 18, cls: "", delay: 0.1 })}
${line(40, 64, "last 12 months", { size: 12, delay: 0.2 })}
${towers}
${IS_SAMPLE ? sampleTag(W, theme) : ""}`,
    });
}

async function languagesCard(theme) {
    const t = THEMES[theme];
    const accent = cfg.accent[theme];
    const W = HALF, H = 330;

    // 100 squares, one per percent. Largest first, and the remainder is
    // "other", so the grid always holds exactly a hundred.
    const top = data.languages.slice(0, 5);
    const used = top.reduce((a, l) => a + l.pct, 0);
    const legend = used < 99.4 ? [...top, { name: "Other", pct: 100 - used }] : top;
    const shades = ramp(theme, Math.max(2, legend.length)).reverse();

    const counts = legend.map((l) => Math.max(1, Math.round(l.pct)));
    while (counts.reduce((a, b) => a + b, 0) > 100) counts[counts.indexOf(Math.max(...counts))] -= 1;
    while (counts.reduce((a, b) => a + b, 0) < 100) counts[counts.indexOf(Math.max(...counts))] += 1;

    const order = [];
    counts.forEach((n, i) => { for (let k = 0; k < n; k++) order.push(i); });

    const cell = 20, gapL = 4, step = cell + gapL;
    const gx = 40, gy = 86;
    const grid = order.map((idx, i) => {
        const col = i % 10, row = Math.floor(i / 10);
        return sq(gx + col * step, gy + row * step, cell, shades[idx], 0.4 + i * 0.018);
    }).join("");

    const lx = gx + 10 * step + 30;
    const key = legend.map((l, i) => {
        const y = gy + 14 + i * 30;
        return `${sq(lx, y - 7, 14, shades[i], 0.9 + i * 0.1)}
${line(lx + 24, y, `${l.name.slice(0, 16)} ${l.pct.toFixed(1)}%`, { size: 13, delay: 1 + i * 0.1 })}`;
    }).join("\n");

    const chars = legend.map((l) => l.name).join("") + "0123456789.% Languagesone square = 1Other";
    const css = `${await fontFace(chars)}\n${POP_KEYFRAMES}`;
    return card({
        w: W, h: H, theme, css, cycle: 12,
        title: "Share of code by language",
        body: `${line(40, 42, "Languages", { size: 18, cls: "", delay: 0.1 })}
${line(40, 64, "one square = 1%", { size: 12, delay: 0.2 })}
${grid}
${key}
${IS_SAMPLE ? sampleTag(W, theme) : ""}`,
    });
}

// ------------------------------------------------------------------- 6. streak

async function streakCard(theme) {
    const t = THEMES[theme];
    const accent = cfg.accent[theme];
    const W = FULL, H = 290;

    // Pad the head of the calendar so the first column starts on a Sunday and
    // the graph lines up the way GitHub's own does.
    const days = calendar.slice(-371);
    const lead = new Date(days[0].date).getDay();
    const padded = [...Array(lead).fill(null), ...days];
    const weeks = Math.ceil(padded.length / 7);

    const cell = 13, gapS = 3.4, step = cell + gapS;
    const gx = 44, gy = 92;

    // The longest run is found here rather than trusted from the fetch, so the
    // squares that light up are exactly the ones the number refers to.
    let bestLen = 0, bestEnd = -1, run = 0;
    days.forEach((d, i) => {
        run = d.contributionCount > 0 ? run + 1 : 0;
        if (run > bestLen) { bestLen = run; bestEnd = i; }
    });
    const bestStart = bestEnd - bestLen + 1;

    const cells = padded.map((d, i) => {
        const col = Math.floor(i / 7), row = i % 7;
        const x = gx + col * step, y = gy + row * step;
        if (!d) return "";
        const inRun = i - lead >= bestStart && i - lead <= bestEnd;
        const fill = level(theme, d.contributionCount);
        if (!inRun) {
            return `<rect class="fade" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3" fill="${fill}" style="animation-delay:${(0.3 + col * 0.016).toFixed(3)}s"/>`;
        }
        // The streak lights a day at a time, after the rest of the year is up.
        const d2 = 3.0 + (i - lead - bestStart) * (3.6 / Math.max(1, bestLen));
        return `<rect class="fade" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3" fill="${accent[1]}" style="animation-delay:${(0.3 + col * 0.016).toFixed(3)}s"/>
<rect class="burn" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3" fill="${accent[4]}" style="animation-delay:${d2.toFixed(2)}s"/>`;
    }).join("");

    const fmt = (s) => (s ? new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "-");
    const px = gx + weeks * step + 44;
    const facts = [
        [String(data.contributions), "contributions this year"],
        [`${data.current} days`, "current streak"],
        [`${data.longest} days`, `longest: ${fmt(data.longestFrom)} - ${fmt(data.longestTo)}`],
    ];
    const panel = facts.map(([big, small], i) => {
        const y = gy + 22 + i * 62;
        return `${line(px, y, big, { size: 25, cls: "", delay: 3.4 + i * 0.25 })}
${line(px, y + 24, small, { size: 12, delay: 3.5 + i * 0.25 })}`;
    }).join("\n");

    const chars = facts.map(([a, b]) => a + b).join("") + "Streak0123456789 -JanFebMarAprMayJunJulAugSepOctNovDec";
    const css = `${await fontFace(chars)}
@keyframes fade{0%{opacity:0}6%{opacity:1}74%{opacity:1}80%{opacity:0}100%{opacity:0}}
@keyframes burn{0%{opacity:0}2%{opacity:1}60%{opacity:1}66%{opacity:0}100%{opacity:0}}
.fade{animation:fade var(--cycle) ease-out infinite backwards}
.burn{animation:burn var(--cycle) ease-out infinite backwards}`;

    return card({
        w: W, h: H, theme, css, cycle: 14,
        title: "A year of contributions, with the longest streak lit",
        body: `${line(44, 44, "Streak", { size: 18, cls: "", delay: 0.1 })}
${line(44, 66, "one square = one day", { size: 12, delay: 0.2 })}
${cells}
${panel}
${IS_SAMPLE ? sampleTag(W, theme) : ""}`,
    });
}

// ----------------------------------------------------------------- 7. projects

async function projectsHeadingCard(theme) {
    const accent = cfg.accent[theme];
    const W = FULL, H = 92;
    const dots = Array.from({ length: 24 }, (_, i) =>
        sq(FULL - 60 - i * 14, 38, 10, accent[1 + (i % 4)], 0.3 + i * 0.05)).join("");
    const css = `${await fontFace("Projectsfour I would show you first")}\n${POP_KEYFRAMES}`;
    return card({
        w: W, h: H, theme, css, cycle: 12,
        title: "Projects",
        body: `${line(44, 40, "Projects", { size: 18, cls: "", delay: 0.1 })}
${line(44, 64, "the four I would show you first", { size: 12, delay: 0.2 })}
${dots}`,
    });
}

/** Wrap long text on a monospace grid, by width rather than by word count. */
function wrap(text, size, maxWidth) {
    const max = Math.floor(maxWidth / (size * CH));
    const out = [];
    let cur = "";
    for (const word of text.split(/\s+/)) {
        if (!cur.length) cur = word;
        else if (cur.length + 1 + word.length <= max) cur += " " + word;
        else { out.push(cur); cur = word; }
    }
    if (cur) out.push(cur);
    return out;
}

async function projectCard(theme, p, i) {
    const t = THEMES[theme];
    const accent = cfg.accent[theme];
    const W = HALF, H = 212;
    const body = wrap(p.blurb, 13, W - 96).slice(0, 3);

    const tags = p.tags.slice(0, 3);
    let tx = 40;
    const tagEls = tags.map((tag, k) => {
        const w = textWidth(tag, 11) + 22;
        const el = `<g class="fade" style="animation-delay:${(1.1 + k * 0.12).toFixed(2)}s">
  <rect x="${tx}" y="${H - 54}" width="${w}" height="24" rx="12" fill="${t.grid}" stroke="${t.border}"/>
  <text x="${tx + w / 2}" y="${H - 42}" font-size="11" text-anchor="middle" class="dim">${esc(tag)}</text></g>`;
        tx += w + 8;
        return el;
    }).join("");

    const squares = Array.from({ length: 6 }, (_, k) =>
        sq(W - 48 - k * 14, 36, 10, accent[4 - (k % 4)], 0.3 + k * 0.07)).join("");

    const chars = p.name + p.blurb + p.language + tags.join("") + "-> ";
    const css = `${await fontFace(chars)}\n${POP_KEYFRAMES}`;
    return card({
        w: W, h: H, theme, css, cycle: 12,
        title: `${p.name}: ${p.blurb}`,
        body: `${squares}
${line(40, 46, p.name, { size: 21, cls: "", delay: 0.3 })}
${body.map((l, k) => line(40, 86 + k * 22, l, { size: 13, delay: 0.6 + k * 0.12 })).join("\n")}
<circle class="fade" cx="46" cy="${H - 70}" r="5" fill="${accent[4]}" style="animation-delay:1s"/>
${line(58, H - 70, p.language, { size: 12, delay: 1.05 })}
${tagEls}`,
    });
}

// -------------------------------------------------------- 8. links, 9. footer

async function linkCard(theme, l, i) {
    const t = THEMES[theme];
    const W = QUARTER, H = 76;
    const size = 22;
    const colour = iconColour(l.slug, theme);
    const css = `${await fontFace(l.label)}
@keyframes fade{0%{opacity:0}8%{opacity:1}74%{opacity:1}80%{opacity:0}100%{opacity:0}}
.fade{animation:fade var(--cycle) ease-out infinite backwards}`;
    return card({
        w: W, h: H, theme, css, cycle: 12,
        title: l.label,
        body: `<g class="fade" style="animation-delay:${(0.3 + i * 0.15).toFixed(2)}s">
  <g transform="translate(${W / 2 - textWidth(l.label, 15) / 2 - size - 10} ${H / 2 - size / 2})">${logo(l.slug, size, colour)}</g>
  <text x="${W / 2 + size / 2 - 2}" y="${H / 2}" font-size="15" text-anchor="middle">${esc(l.label)}</text>
</g>`,
    });
}

async function footerCard(theme) {
    const t = THEMES[theme];
    const accent = cfg.accent[theme];
    const W = FULL, H = 132;
    const n = 48, cell = 14, gapF = 4;
    const totalW = n * (cell + gapF) - gapF;
    const gx = (W - totalW) / 2;
    const bar = Array.from({ length: n }, (_, i) =>
        sq(gx + i * (cell + gapF), 62, cell, accent[1 + (i % 3)], 0.8 + i * 0.055)).join("");
    const css = `${await fontFace("git push origin mainEverythingup-to-date.$ ")}\n${POP_KEYFRAMES}`;
    return card({
        w: W, h: H, theme, css, cycle: 12,
        title: "git push origin main - Everything up-to-date",
        body: `${line(W / 2, 36, "$ git push origin main", { size: 15, cls: "", delay: 0.2, anchor: "middle" })}
${bar}
${line(W / 2, 104, "Everything up-to-date.", { size: 13, delay: 4.2, anchor: "middle" })}`,
    });
}

// ------------------------------------------------------------------ the README

function picture(base, alt, width) {
    return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${base}-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${base}-light.svg">
  <img alt="${esc(alt)}" src="profile/cards/${base}-light.svg" width="${width}">
</picture>`;
}

function readme() {
    const p = cfg.projects;
    const pair = (a, b) => `<p align="center">\n${a}\n${b}\n</p>`;
    const linked = (href, inner) => `<a href="${esc(href)}">${inner}</a>`;

    const projectRows = [[p[0], p[1]], [p[2], p[3]]]
        .filter(([a]) => a)
        .map(([a, b]) => pair(
            linked(a.link, picture(`project-${a.name.toLowerCase()}`, `${a.name}: ${a.blurb}`, "49%")),
            b ? linked(b.link, picture(`project-${b.name.toLowerCase()}`, `${b.name}: ${b.blurb}`, "49%")) : ""
        ))
        .join("\n\n");

    const links = cfg.links
        .map((l, i) => linked(l.url, picture(`link-${l.slug}`, l.label, "23%")))
        .join("\n");

    return `<!-- This file is generated. Edit profile/config.json and run \`npm run build\`. -->
<p align="center">
${picture("header", `${cfg.fullName} - ${cfg.role}`, "100%")}
</p>

<p align="center">
${picture("about", "About me, written as a git log", "100%")}
</p>

<p align="center">
${picture("stack", "The tools I build with", "100%")}
</p>

${pair(
        picture("stats", "Commits, pull requests, issues, stars and repositories", "49%"),
        picture("languages", "Share of code by language", "49%")
    )}

<p align="center">
${picture("streak", "A year of contributions, with the longest streak lit", "100%")}
</p>

<p align="center">
${picture("projects", "Projects", "100%")}
</p>

${projectRows}

<p align="center">
${links}
</p>

<p align="center">
${picture("footer", "git push origin main - Everything up-to-date", "100%")}
</p>
`;
}

// ---------------------------------------------------------------------- render

await rm(CARDS, { recursive: true, force: true });
await mkdir(CARDS, { recursive: true });

let count = 0;
for (const theme of THEME_NAMES) {
    const written = {
        header: await headerCard(theme),
        about: await aboutCard(theme),
        stack: await stackCard(theme),
        stats: await statsCard(theme),
        languages: await languagesCard(theme),
        streak: await streakCard(theme),
        projects: await projectsHeadingCard(theme),
        footer: await footerCard(theme),
    };
    for (const [i, p] of cfg.projects.entries()) {
        written[`project-${p.name.toLowerCase()}`] = await projectCard(theme, p, i);
    }
    for (const [i, l] of cfg.links.entries()) {
        written[`link-${l.slug}`] = await linkCard(theme, l, i);
    }
    for (const [name, svg] of Object.entries(written)) {
        await writeFile(join(CARDS, `${name}-${theme}.svg`), svg);
        count++;
    }
}

await writeFile(join(ROOT, "README.md"), readme());
console.log(`Wrote ${count} cards to profile/cards/ and README.md.`);
if (IS_SAMPLE) console.log('Numbers are sample data; every card using one says so.');
