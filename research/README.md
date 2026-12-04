# Research: how the Opo 2 palette was found

Opo 2 was not tuned by hand. Its colors are the result of a search against a
written spec: every requirement below is a penalty in `spec.mjs`, and a
palette is accepted only when every penalty is zero. This folder keeps the
spec, the search, the results and the export, so the work can be checked,
repeated or extended without starting over.

## Goal

The most accessible theme possible, for as many people as possible: readable
for low vision, usable with every type of color vision deficiency (CVD), and
passing both WCAG 2 and APCA, the contrast method proposed for WCAG 3. Nothing
from earlier Opo versions was kept as a constraint, apart from the warm
paper-like background.

## The spec

Per variant (light, dark, high contrast), checked on all 10 surfaces: `bg`,
`bgPanel`, `bgHover` and 7 tints (info, success, warning and error messages,
text selection, list selection, neutral).

| Requirement | Light, dark | High contrast |
|---|---|---|
| Body text, code, semantic colors: APCA | Lc 75 | Lc 75, body text Lc 90 |
| Secondary text (textMid, textFaint, comments): APCA | Lc 60 | Lc 75 |
| All text: WCAG 2 | 4.5:1 | 7:1 |
| Background-colored text on fills (badges Lc 60, selection Lc 75) | WCAG target | WCAG target |
| Fills and borders vs background (WCAG 1.4.11, APCA) | 3:1, Lc 45 | 3:1, Lc 45 |
| Semantic color pairs, CIEDE2000 under CVD | 9 + 2 | 9 + 2 |
| Semantic colors vs body text and comments, under CVD | 4.5 + 2 | 4.5 + 2 |
| Alert tints vs each other: normal vision / under CVD | 8 / 3 + 2 | 8 / 3 + 2 |
| Alert tints calm (chroma) | 0.06 or less | 0.06 or less |
| Info (the accent) vs body text, CIEDE2000 | 25 | 25 |
| Other semantic colors vs body text, CIEDE2000 | 18 | 18 |
| Tints visible vs bg (selection 8, list 5, others 4) | yes | yes |
| Visible text hierarchy (text > textMid > textFaint, comment quieter) | yes | yes |
| Semantic colors read as their meaning (hue range, chroma floor, not neon) | yes | yes |

CVD is simulated with culori (Brettel, Viénot and Mollon at full severity) for
deuteranopia, protanopia and tritanopia; the distance used is the smallest
CIEDE2000 over normal vision and the three simulations. "+ 2" is a margin
above each minimum, for partial CVD, other displays and rounding.

Dark error has a chroma of at least 0.075, so it reads as red rather than near-white pink; to stay apart from it under CVD, dark warning may reach chroma 0.176 instead of 0.16 (0.175 plus one 8-bit step). Light secondary text (textMid) keeps a warm brown tone (chroma 0.025 or more, hue 35-85), which was chosen over gray.

Text stays near-neutral (chroma 0.035 or less; light body text 0.015 or less, since warm brown text on warm paper was rejected), except dark body text, which may be a light cream (0.045) so it differs from the light blue accent.

Hue ranges: info 234-242 (blue, not violet), success 150-185, warning 60-95,
error 22-45. Backgrounds: light L 0.975-0.99 warm (hue 70-90), dark L
0.17-0.22, high contrast L 0.99-1.

APCA is implemented in `../src/apca.js` (APCA-W3 0.0.98G-4g constants), so no
dependency is added. Every color is evaluated as the 8-bit hex that ships.

## Method

Simulated annealing per variant (`MODE=light|dark|hc`), in OKLCH: lightness,
chroma and hue of each color move in small random steps; a step is kept when
it lowers the total penalty, or sometimes when it does not (to escape local
minima). Several seeds per variant, then a polish run (`POLISH=1`) from the
best result. A small bonus favors more saturated semantic colors once all
penalties are zero, so colors keep their identity.

The terminal colors (`ansi-search.mjs`) are searched the same way afterwards:
magenta, cyan and the six bright colors, with APCA Lc 75 and the WCAG target on
the background and on the selection tint, and CIEDE2000 under CVD of at least
5 + 2 between the six chromatic colors of each set. Red, yellow and blue are
the error, warning and info colors; in dark and high contrast the terminal
green is searched too (`FREE=2`), because cyan has no room between success and
info otherwise.

## What the search showed

- **APCA Lc 75 on a light background needs dark colors** (L of about 0.41 or
  less). At that lightness blue and amber have little chroma in sRGB, so the
  light info color is a deep blue and the light warning color an
  olive amber; their tints and badges carry the brighter identity.
- **On a dark background Lc 75 needs L of about 0.83 or more**, where sRGB has
  little room for blue and purple. A fifth syntax color (purple) could not be
  both colored and apart from blue under CVD in dark, so Opo 2 uses four
  semantic colors plus text and comments; keywords are bold body text.
- **Under protanopia and deuteranopia mostly a blue-yellow axis and lightness
  remain.** Four semantic colors at nearly the same lightness are therefore
  the tightest constraint; most pairs sit just at their minimum + 2.
- **Without a rule for it, the accent drifts toward the text color.** The search first made light blue darker than APCA needs (Lc 86), to keep it apart from green under CVD by lightness, which made blue headings look almost black. The rule "info at least CIEDE2000 25 from body text" fixed that: the search moved green instead.
- **Calm tints need a lower CVD bar.** Tints may not be lighter than the background, and darker tints cost the text on them contrast, so lightness gives almost no room to tell them apart: hue and chroma do the work. Distance 5 + 2 under CVD forced chroma up to 0.095 (loud mint and yellow); with tints capped at 0.06, the search could not hold 5 + 2, so the bar is 3 + 2. The label, the colored edge and the colored title carry the meaning, and the role colors keep 9 + 2.
- **Dark error cannot be a true red at Lc 75.** It must reach Lc 75 on every dark tint, and the lightest tints (success, neutral) push it to L 0.87 or more, where sRGB has little red. The search reached chroma 0.075 (salmon, `#ffc4ac`), not 0.09.
- **High contrast** needs body text at Lc 90, which forces pure black text; the
  semantic colors stay at Lc 75 so they can keep some color.

## Known limits

Some tools fix one side of a color pair, so APCA cannot be met together with
WCAG there. WCAG still passes; `npm run audit` lists these instead of hiding
them:

- **Slack (dark)**: Slack draws white text on the mention badge, so the badge
  must stay dark; against the dark sidebar it reaches 3:1 but only Lc 31.6.
  Slack's fills (selected item, presence dot, badge) use the most saturated
  color of their role's hue that meets what they are used for, rather than
  the text-level role colors, which look gray as fills.
- **iA Presenter**: Accent2-6 have one value for light and dark slides. 3:1 on
  both backgrounds and Lc 45 on both cannot hold at once; the accents reach at
  least Lc 41.4 on both, with CVD distance 10.8 between them.

## Files

| File | What it is |
|---|---|
| `spec.mjs` | The spec (`evaluate`), the palette model (`build`) and the search |
| `ansi-search.mjs` | The terminal color search |
| `combine.mjs` | Joins three per-variant results into one palette and reports all issues |
| `export.mjs` | Writes the results into `../src/palette.js` and `../src/ansi.js` |
| `results/light.json`, `dark.json`, `hc.json` | Accepted result per variant |
| `results/palette.json` | The three combined (input for the ANSI search and the export) |
| `results/ansi-*.json` | Accepted terminal colors per variant |

## Repeat or extend

From the repository root:

```bash
cd research
# Search one variant: CVD margin, seed, iterations, start file (or -), output
MODE=dark node spec.mjs 2 42 200000 - /tmp/dark.json
# Polish from a result
MODE=dark POLISH=1 node spec.mjs 2 7 150000 /tmp/dark.json /tmp/dark-p.json
# Join and check (prints every remaining issue; "none" means accepted)
node combine.mjs results/light.json /tmp/dark-p.json results/hc.json results/palette.json
# Terminal colors for a variant (FREE=2 also searches the terminal green)
FREE=2 node ansi-search.mjs results/palette.json dark 11 250000 /tmp/ansi-dark.json
# Write the accepted results into src/, then build and audit
node export.mjs && cd .. && npm run build && npm run audit
```

To change a requirement, edit `evaluate` in `spec.mjs` (and the matching check
in `../src/validate.js`, which is the build gate), rerun from the current
results as start files, and export. The build refuses any palette that does
not pass.
