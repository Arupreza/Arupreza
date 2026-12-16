# The cards

`../README.md` is generated. Do not edit it by hand: the next run overwrites it.

## Change something

Everything you would want to change is in `config.json` — your name, role,
location, the four `git log` lines, the stack, the four projects, the links and
the accent colours. Edit that one file, then:

```bash
npm ci                      # first time only
npm run build               # fetch (if a token is set) + redraw + rewrite README.md
npm run preview             # look at it: light beside dark, at GitHub's width
```

Then commit and push. The daily workflow redraws the numbers on its own, so run
`git pull` before your next edit or you will conflict with its commits.

Node 22 or newer. `sharp` needs it, and the workflow pins the same version.

## What is here

| File | Does |
|---|---|
| `config.json` | every word and colour on the cards. The only file to edit. |
| `avatar.jpg` | the source photo. `config.json` → `avatar.crop` is the face box in its own pixels. |
| `fetch.mjs` | reads the GitHub GraphQL API into `data/github.json`. No token: prints why, exits 0. |
| `render.mjs` | draws all 32 SVGs into `cards/` and writes `../README.md`. |
| `preview.mjs` | a local server showing both themes at 1012px. |
| `lib/svg.mjs` | the card shell, the palette, the embedded font. |
| `lib/pixelfont.mjs` | the 5x7 font the header name is spelled in. |
| `assets/` | JetBrains Mono, subset into each card at build time, and its licence. |

## Three constraints worth knowing

**A README image cannot run JavaScript**, so every animation is a CSS keyframe
inside the SVG, and the font travels inside each card as base64 — nothing is
fetched from outside.

**An SVG cannot have clickable regions**, which is why each project and each
link is its own card, wrapped in an `<a>` in the README rather than linked
internally.

**The numbers are never invented.** With no fetched data the cards fall back to
sample figures and carry a "Sample data" label until the workflow has run once.

## If something looks wrong

- *Cards are blank in some preview tool* — it is not running the animation.
  Real browsers are fine; the resting state is the finished card.
- *The face is unclear* — crop tighter in `config.json` → `avatar.crop`. A plain,
  light background helps more than resolution does.
- *The name does not fit* — `headerName` takes up to 8 characters: A–Z, 0–9, `-`
  and `.` only. Use initials if it will not fit.
- *A logo is missing* — the slug must be a [simple-icons](https://simpleicons.org)
  slug. Anything unknown gets a drawn fallback icon rather than a blank tile.
- *Numbers look low* — only public work counts until you turn on private
  contributions: your profile → Contribution settings, above the graph.
- *The workflow fails on push* — repo Settings → Actions → General → Workflow
  permissions → Read and write permissions.
