// ANSI search per variant: magenta and cyan for the normal set, and the six
// bright colors. Each is body text in a terminal, so APCA >= 75 and the WCAG
// target on the background and on the selection tint; the six chromatic
// colors of each set stay apart under CVD (min 5, +2 margin).
import { readFileSync, writeFileSync } from 'node:fs';
import { build, apca } from './spec.mjs';
import * as C from 'culori';
const { wcagContrast, formatHex, clampChroma, parse, differenceCiede2000, filterDeficiencyDeuter, filterDeficiencyProt, filterDeficiencyTrit, oklch } = C;
const dE = differenceCiede2000(); const SIMS = [(c) => c, filterDeficiencyDeuter(1), filterDeficiencyProt(1), filterDeficiencyTrit(1)];
const [, , file, mode, seedArg, iterArg, out, from] = process.argv;
const P = JSON.parse(readFileSync(file)); const v = build(P, mode);
let seed = +seedArg; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const hx = (o) => parse(formatHex(clampChroma({ mode: 'oklch', ...o }, 'oklch')));
const target = mode === 'hc' ? 7 : 4.5; const dir = mode === 'dark' ? 1 : -1;
const fixed = { 1: oklch(v.error), 2: oklch(v.success), 3: oklch(v.warning), 4: oklch(v.info) };
const HR = { 1: [15, 50], 2: [145, 190], 3: [60, 100], 4: [225, 255], 5: [310, 360], 6: [170, 225] };
const MIN = 7;
// Normal slots 1-4 use the semantic colors; FREE=2 lets the search pick a
// terminal green when cyan has no room between success and info
const FREE = (process.env.FREE || '').split(',').filter(Boolean).map(Number);
function evaluate(S, report) {
  let pen = 0; const issues = [];
  const bad = (x, w, m) => { if (x > 1e-6) { pen += x * w; if (report) issues.push(`${m} (${x.toFixed(2)})`); } };
  const n = [null, ...[1, 2, 3, 4].map(i => hx(FREE.includes(i) && S.f && S.f[i] ? S.f[i] : fixed[i])), hx(S.n5), hx(S.n6)];
  const b = [null, ...[1, 2, 3, 4, 5, 6].map(i => hx(S.b[i]))];
  for (const [set, cols] of [['normal', n], ['bright', b]]) {
    for (let i = 1; i <= 6; i++) {
      for (const [bn, bg] of [['bg', v.bg], ['selection', v.selection]]) {
        bad(75.5 - apca(cols[i], bg), 10, `${set} ${i} APCA on ${bn}`);
        bad(target + 0.05 - wcagContrast(cols[i], bg), 100, `${set} ${i} WCAG on ${bn}`);
      }
      const o = oklch(cols[i]); bad((mode === 'dark' ? 0.035 : 0.04) - o.c, 200, `${set} ${i} gray`);
      if (mode !== 'dark') bad(0.24 - o.l, 200, `${set} ${i} near black`);
      for (let j = i + 1; j <= 6; j++) { const d = Math.min(...SIMS.map(s => dE(s(cols[i]), s(cols[j])))); bad(MIN - d, 5, `${set} CVD ${i}/${j} ${d.toFixed(1)}`); }
    }
  }
  for (let i = 1; i <= 6; i++) {   // bright is a visible step in the expected direction
    bad((mode === 'dark' ? 0 : 0.02) - dir * (oklch(b[i]).l - oklch(n[i]).l), 100, `bright ${i} direction`);
    bad(3 - dE(b[i], n[i]), 5, `bright ${i} step`);
  }
  return { pen, issues };
}
const start = { n5: { l: mode === 'dark' ? 0.85 : 0.4, c: 0.12, h: 345 }, n6: { l: mode === 'dark' ? 0.85 : 0.4, c: 0.08, h: 200 }, b: {} };
for (let i = 1; i <= 6; i++) { const s = i <= 4 ? fixed[i] : i === 5 ? start.n5 : start.n6; start.b[i] = { l: s.l + dir * 0.04, c: s.c, h: s.h ?? 0 }; }
start.f = Object.fromEntries(FREE.map(i => [i, { l: fixed[i].l, c: fixed[i].c, h: Math.min(Math.max(fixed[i].h, HR[i][0]), HR[i][1]) }]));
const clone = (x) => JSON.parse(JSON.stringify(x)); const clamp = (x, a, z) => Math.max(a, Math.min(z, x));
let cur = from ? (({ n5, n6, b, f }) => ({ n5, n6, b, f: f || start.f }))(JSON.parse(readFileSync(from))) : start, ce = evaluate(cur).pen, best = cur, bp = ce; const ITER = +iterArg;
for (let it = 0; it < ITER; it++) {
  const T = 0.05 * (1 - it / ITER) + 0.002; const q = clone(cur); const k = Math.floor(rand() * (8 + FREE.length));
  const o = k === 0 ? q.n5 : k === 1 ? q.n6 : k < 8 ? q.b[k - 1] : q.f[FREE[k - 8]]; const idx = k === 0 ? 5 : k === 1 ? 6 : k < 8 ? k - 1 : FREE[k - 8];
  const r = rand();
  if (r < 0.4) o.l = clamp(o.l + (rand() - 0.5) * T * 2, 0.1, 0.99); else if (r < 0.75) o.c = clamp(o.c + (rand() - 0.5) * T * 2, 0, 0.3);
  else o.h = clamp(o.h + (rand() - 0.5) * T * 200, ...HR[idx]);
  const e = evaluate(q).pen;
  if (e < ce || rand() < Math.exp((ce - e) / T)) { cur = q; ce = e; if (e < bp) { best = q; bp = e; } }
}
const res = evaluate(best, true);
const hexes = { normal: [1, 2, 3, 4].map(i => formatHex(hx(FREE.includes(i) ? best.f[i] : fixed[i]))).concat([formatHex(hx(best.n5)), formatHex(hx(best.n6))]), bright: [1, 2, 3, 4, 5, 6].map(i => formatHex(hx(best.b[i]))) };
writeFileSync(out, JSON.stringify({ mode, ...best, hexes }));
console.log(mode, out, 'pen', bp.toFixed(3), JSON.stringify(hexes), '|', res.issues.join('; '));
