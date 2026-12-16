// A local preview of the cards at GitHub's README width, light beside dark.
//
//   node profile/preview.mjs        then open the link it prints
//
// It exists because the cards are only ever right in a browser: the animation
// is CSS inside each SVG, so a still image proves nothing about the loop.
import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join, extname } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const PORT = Number(process.env.PORT) || 8787;

const TYPES = { ".svg": "image/svg+xml", ".html": "text/html; charset=utf-8" };

// The order the README uses, so the preview reads like the profile does.
const ORDER = ["header", "about", "stack", "stats", "languages", "streak", "projects"];
const rank = (n) => {
    const i = ORDER.indexOf(n);
    if (i >= 0) return i;
    if (n.startsWith("project-")) return ORDER.length;
    if (n.startsWith("link-")) return ORDER.length + 1;
    return ORDER.length + 2;            // footer last
};

async function page() {
    const files = (await readdir(join(HERE, "cards"))).filter((f) => f.endsWith("-light.svg"));
    const names = files.map((f) => f.replace("-light.svg", ""))
        .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));

    const rows = names.map((n) => `
    <section>
      <h2>${n}</h2>
      <div class="pair">
        <figure class="light"><img src="/profile/cards/${n}-light.svg" alt="${n} light"><figcaption>light</figcaption></figure>
        <figure class="dark"><img src="/profile/cards/${n}-dark.svg" alt="${n} dark"><figcaption>dark</figcaption></figure>
      </div>
    </section>`).join("");

    return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>Profile cards preview</title>
<style>
  :root{color-scheme:dark}
  body{margin:0;padding:32px;background:#0d1117;color:#e6edf3;
       font:15px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace}
  header{max-width:1012px;margin:0 auto 28px}
  h1{font-size:19px;margin:0 0 6px}
  p.note{color:#8b949e;margin:0}
  section{max-width:1012px;margin:0 auto 34px}
  h2{font-size:13px;color:#8b949e;font-weight:400;margin:0 0 8px;letter-spacing:.06em;text-transform:uppercase}
  .pair{display:grid;grid-template-columns:1fr 1fr;gap:14px}
  figure{margin:0;border:1px solid #30363d;border-radius:10px;overflow:hidden}
  figure.light{background:#ffffff}
  figure.dark{background:#0d1117}
  img{display:block;width:100%}
  figcaption{font-size:11px;color:#8b949e;padding:5px 9px;border-top:1px solid #30363d}
  /* 1012px is the width GitHub gives a README on a wide screen. */
</style></head><body>
<header>
  <h1>Profile cards</h1>
  <p class="note">Each pair is one card: light on the left, dark on the right.
  The column is 1012px wide, which is what GitHub gives a README. Watch one
  card for a full loop - it builds, holds, clears and rebuilds.</p>
</header>
${rows}
</body></html>`;
}

createServer(async (req, res) => {
    try {
        const url = decodeURIComponent((req.url || "/").split("?")[0]);
        if (url === "/" || url === "/index.html") {
            res.writeHead(200, { "Content-Type": TYPES[".html"] });
            return res.end(await page());
        }
        // Serve only the cards, and only by a path that cannot climb out.
        if (!/^\/profile\/cards\/[A-Za-z0-9._-]+\.svg$/.test(url)) {
            res.writeHead(404).end("not found");
            return;
        }
        const body = await readFile(join(ROOT, url));
        res.writeHead(200, { "Content-Type": TYPES[extname(url)], "Cache-Control": "no-store" });
        res.end(body);
    } catch {
        res.writeHead(404).end("not found");
    }
}).listen(PORT, "127.0.0.1", () => {
    console.log(`Preview at http://127.0.0.1:${PORT}/   (ctrl-c to stop)`);
});
