// Fresh accessible palette search, not anchored to Opo.
// Per variant (light, dark, hc): backgrounds, 4 neutral text colors,
// 5 chromatic roles (info, success, warning, error, purple) and independent
// tints (4 alert tints, text selection, list selection, neutral).
import { readFileSync, writeFileSync } from 'node:fs';
import * as C from 'culori';
const { rgb, wcagContrast, formatHex, clampChroma, differenceCiede2000, parse, filterDeficiencyDeuter, filterDeficiencyProt, filterDeficiencyTrit } = C;
const dE = differenceCiede2000();
const SIMS = [(c) => c, filterDeficiencyDeuter(1), filterDeficiencyProt(1), filterDeficiencyTrit(1)];

const CVD_MARGIN = +(process.argv[2] ?? 2);
const DARK_MARGIN = +(process.env.DARK_MARGIN ?? CVD_MARGIN);
let seed = +(process.argv[3] ?? 1);
const ITER = +(process.argv[4] ?? 150000);
const OUT = process.argv[6] ?? `spec-${CVD_MARGIN}-${process.argv[3] ?? 1}.json`;
const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

function Y(c) { const r = rgb(c); const f = (x) => Math.pow(Math.max(0, Math.min(1, x)), 2.4); let y = 0.2126729 * f(r.r) + 0.7151522 * f(r.g) + 0.072175 * f(r.b); return y < 0.022 ? y + Math.pow(0.022 - y, 1.414) : y; }
export function apca(t, b) { const yt = Y(t), yb = Y(b); if (Math.abs(yb - yt) < 0.0005) return 0; let o;
  if (yb > yt) { const s = (yb ** 0.56 - yt ** 0.57) * 1.14; o = s < 0.1 ? 0 : s - 0.027; } else { const s = (yb ** 0.65 - yt ** 0.62) * 1.14; o = s > -0.1 ? 0 : s + 0.027; } return Math.abs(o * 100); }
const maxCache = new Map();
export function maxChroma(l, h) {
  const key = `${l.toFixed(3)}|${h.toFixed(1)}`; if (maxCache.has(key)) return maxCache.get(key);
  let lo = 0, hi = 0.4; for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (C.displayable({ mode: 'oklch', l, c: mid, h })) lo = mid; else hi = mid; }
  maxCache.set(key, lo); return lo;
}
const hx = (c) => parse(formatHex(clampChroma(c, 'oklch')));

export const MODES = ['light', 'dark', 'hc'];
export const NEUTRALS = ['text', 'textMid', 'textFaint', 'comment'];
export const ROLES = ['info', 'success', 'warning', 'error'];
export const SEMANTIC = ['info', 'success', 'warning', 'error'];
export const TINTS = ['infoTint', 'successTint', 'warningTint', 'errorTint', 'selection', 'listSelection', 'neutralTint'];
const TINT_HUE = { infoTint: 'info', successTint: 'success', warningTint: 'warning', errorTint: 'error', selection: 'info', listSelection: 'info', neutralTint: null };
export const HUE_RANGE = { info: [234, 242], success: [150, 185], warning: [60, 95], error: [22, 45], purple: [320, 355], neutral: [50, 90] };
const BG = { light: { l: [0.975, 0.99], c: [0.008, 0.02], h: [70, 90] }, dark: { l: [0.17, 0.22], c: [0.005, 0.02], h: [50, 90] }, hc: { l: [0.99, 1], c: [0, 0.006], h: [70, 90] } };
const OFF = { light: [-0.02, -0.045], dark: [0.025, 0.05], hc: [-0.02, -0.045] };

export function build(P, m) {
  const H = (P.hues && P.hues[m]) || P.hue;
  const p = P[m]; const b = p.bg; const nh = H.neutral;
  const bgc = (dl) => hx({ mode: 'oklch', l: b.l + dl, c: b.c, h: b.h });
  const v = { bg: bgc(0), bgPanel: bgc(OFF[m][0]), bgHover: bgc(OFF[m][1]) };
  for (const k of NEUTRALS) v[k] = hx({ mode: 'oklch', l: p[k].l, c: p[k].c, h: nh });
  for (const k of ROLES) v[k] = hx({ mode: 'oklch', l: p[k].l, c: p[k].c, h: H[k] + (p[k].dh || 0) });
  for (const t of TINTS) v[t] = hx({ mode: 'oklch', l: p[t].l, c: p[t].c, h: TINT_HUE[t] ? H[TINT_HUE[t]] : nh });
  return v;
}

export function evaluate(P, report = false) {
  let pen = 0, bonus = 0; const issues = []; const stats = { minLc: 999, minCvd: 999, minTint: 999 };
  const bad = (x, w, msg) => { if (x > 1e-6) { pen += x * w; if (report) issues.push(`${msg} (${x.toFixed(3)})`); } };
  const O = (c) => C.oklch(c);
  for (const m of (process.env.MODE ? [process.env.MODE] : MODES)) {
    const v = build(P, m); const p = P[m];
    const target = m === 'hc' ? 7 : 4.5;
    const surfaces = ['bg', 'bgPanel', 'bgHover', ...TINTS];
    const BODY = ['text', ...ROLES], SECOND = ['textMid', 'textFaint', 'comment'];
    const need = (f) => f === 'text' ? (m === 'hc' ? 90.5 : 75.5) : BODY.includes(f) ? 75.5 : (m === 'hc' ? 75.5 : 60.5);
    for (const s of surfaces) for (const f of [...BODY, ...SECOND]) {
      const lc = apca(v[f], v[s]); stats.minLc = Math.min(stats.minLc, lc - need(f));
      bad(need(f) - lc, 40, `${m} APCA ${f} on ${s} ${lc.toFixed(1)}`);
      bad(target + 0.05 - wcagContrast(v[f], v[s]), 200, `${m} WCAG ${f} on ${s}`);
    }
    for (const r of ROLES) {   // bg-colored text on a solid fill: badges 60, selection (info) 75
      const n = r === 'info' ? 75.5 : 60.5;
      bad(n - apca(v.bg, v[r]), 40, `${m} APCA bg on ${r} fill`);
      bad(target + 0.05 - wcagContrast(v.bg, v[r]), 200, `${m} WCAG bg on ${r} fill`);
      bad(3.05 - wcagContrast(v[r], v.bg), 200, `${m} non-text ${r}`);
      bad(45.5 - apca(v[r], v.bg), 40, `${m} APCA non-text ${r}`);
    }
    bad(3.05 - wcagContrast(v.textMid, v.bg), 200, `${m} border (textMid) 3:1`);
    // Roles: distinct under normal vision and all three CVD types, +margin
    for (let i = 0; i < ROLES.length; i++) for (let j = i + 1; j < ROLES.length; j++) {
      const d = Math.min(...SIMS.map(s => dE(s(v[ROLES[i]]), s(v[ROLES[j]]))));
      stats.minCvd = Math.min(stats.minCvd, d - 9); bad(9 + CVD_MARGIN - d, 20, `${m} CVD ${ROLES[i]}/${ROLES[j]} ${d.toFixed(1)}`); bonus += Math.min(d, 20) * 0.001;
    }
    for (const r of ROLES) {
      const o = O(v[r]);
      // Info is the accent (links, headings, eyebrows next to body text), so it must read as blue, not as text
      bad((r === 'info' ? 25 : 18) - dE(v[r], v.text), 10, `${m} ${r} close to text`);
      bad(8 - dE(v[r], v.textMid), 1, `${m} ${r} close to textMid`);
      bad(8 - dE(v[r], v.comment), 1, `${m} ${r} close to comment`);
      // In code, keywords (body text, bold) and comments (italic) sit next to
      // strings, types and functions (the semantic colors): apart under CVD too
      const cvdText = Math.min(...SIMS.map(s => dE(s(v[r]), s(v.text))));
      const cvdComment = Math.min(...SIMS.map(s => dE(s(v[r]), s(v.comment))));
      bad(6.6 - cvdText, 10, `${m} ${r}/text alike under CVD ${cvdText.toFixed(1)}`);
      bad(6.6 - cvdComment, 10, `${m} ${r}/comment alike under CVD ${cvdComment.toFixed(1)}`);
      const floor = r === 'purple' && m === 'dark' ? 0.05 : Math.max(m === 'dark' && r !== 'info' ? 0.05 : 0.04, 0.6 * maxChroma(o.l, o.h ?? 0));
      bad(floor - o.c, 100, `${m} ${r} not colored (floor ${floor.toFixed(3)})`);
      // Dark error must read as red, not as near-white pink next to body text
      if (m === 'dark' && r === 'error') bad(0.075 - o.c, 100, 'dark error reads as pink-white');
      bonus += 0.3 * Math.min(1, o.c / Math.max(0.02, maxChroma(o.l, o.h ?? 0))) + 1.5 * Math.min(o.c, 0.15);
      // Dark warning may be a little brighter: it has to stay apart from the
      // more saturated dark error under CVD
      bad(o.c - (m === 'dark' ? (r === 'warning' ? 0.176 : 0.16) : 0.2), 50, `${m} ${r} neon`);
      if (m !== 'dark') bad((r === 'error' || r === 'warning' ? 0.33 : 0.30) - o.l, 100, `${m} ${r} too dark to read as ${r}`);
    }
    // Dark body text may be a light cream, so it differs from the light blue accent
    for (const k of NEUTRALS) bad(O(v[k]).c - (m === 'dark' && k === 'text' ? 0.045 : 0.035), 100, `${m} ${k} too colored`);
    // Light body text stays a near-neutral ink: warm brown text on warm paper was rejected
    if (m !== 'dark') bad(O(v.text).c - 0.015, 100, `${m} text not neutral`);
    // Light secondary text (intro, lede) keeps a warm brown tone, which was chosen
    if (m === 'light') { const t = O(v.textMid); bad(0.025 - t.c, 100, 'light textMid not warm'); bad(Math.abs((t.h ?? 0) - 60) - 25, 1, 'light textMid hue not brown'); }
    const dir = m === 'dark' ? -1 : 1; const L = (k) => O(v[k]).l;
    bad(0.05 - dir * (L('textMid') - L('text')), 100, `${m} textMid step`);
    bad(0.03 - dir * (L('textFaint') - L('textMid')), 100, `${m} textFaint step`);
    bad(0.05 - dir * (L('comment') - L('text')), 100, `${m} comment not quieter`);
    bad(6 - dE(v.text, v.textMid), 5, `${m} textMid not visibly different`);
    bad(4 - dE(v.textMid, v.textFaint), 5, `${m} textFaint not visibly different`);
    bad(8 - dE(v.text, v.comment), 5, `${m} comment not visibly quieter`);
    if (m === 'light') bad(0.2 - L('text'), 100, 'light text pure black');
    if (m === 'dark') bad(L('text') - 0.93, 100, 'dark text pure white');
    // Tints: really tinted, on the right side of bg, visible
    const alert = ['infoTint', 'successTint', 'warningTint', 'errorTint'];
    for (const t of TINTS) {
      const o = O(v[t]); const ob = O(v.bg);
      const vis = t === 'selection' ? 8 : t === 'listSelection' ? 5 : 4;
      const d = dE(v[t], v.bg); stats.minTint = Math.min(stats.minTint, d - vis); bad(vis - d, 10, `${m} ${t} not visible ${d.toFixed(1)}`);
      if (t !== 'neutralTint') bad(0.02 - o.c, 100, `${m} ${t} not tinted`); else bad(o.c - 0.035, 100, `${m} neutralTint colored`);
      // Alert tints stay calm: they differ by lightness as well as hue, not by loud color
      if (alert.includes(t)) bad(o.c - Number(process.env.TINTCAP || 0.06), 100, `${m} ${t} too loud`);
      if (m === 'dark') bad(ob.l + 0.02 - o.l, 100, `${m} ${t} darker than bg`); else bad(o.l - (ob.l - 0.01), 100, `${m} ${t} lighter than bg`);
    }
    for (let i = 0; i < alert.length; i++) for (let j = i + 1; j < alert.length; j++) {
      const dn = dE(v[alert[i]], v[alert[j]]); bad(8 - dn, 10, `${m} ${alert[i]}/${alert[j]} alike ${dn.toFixed(1)}`);
      const dc = Math.min(...SIMS.slice(1).map(s => dE(s(v[alert[i]]), s(v[alert[j]])))); bad(Number(process.env.TINTCVD || 5.1) - dc, 10, `${m} ${alert[i]}/${alert[j]} alike under CVD ${dc.toFixed(1)}`);
      bonus += Math.min(dn, 12) * 0.001;
    }
    for (const f of ['l', 'c', 'h']) { const [a, b] = BG[m][f]; bad(a - p.bg[f], 100, `${m} bg ${f} low`); bad(p.bg[f] - b, 100, `${m} bg ${f} high`); }
  }
  return { cost: pen - bonus, pen, bonus, issues, stats };
}

function rnd(a, b) { return a + rand() * (b - a); }
function init() {
  if (process.argv[5] && process.argv[5] !== '-') return JSON.parse(readFileSync(process.argv[5]));
  const P = { hue: {} };
  for (const k of [...ROLES, 'neutral']) P.hue[k] = rnd(...HUE_RANGE[k]);
  const base = { light: [0.28, 0.38, 0.93], dark: [0.9, 0.85, 0.27], hc: [0.2, 0.3, 0.95] };
  for (const m of MODES) {
    const [tl, rl, tintl] = base[m]; const dir = m === 'dark' ? -1 : 1;
    P[m] = { bg: { l: rnd(...BG[m].l), c: rnd(...BG[m].c), h: rnd(...BG[m].h) } };
    P[m].text = { l: tl, c: 0.012 }; P[m].textMid = { l: tl + dir * 0.07, c: 0.012 }; P[m].textFaint = { l: tl + dir * 0.1, c: 0.012 }; P[m].comment = { l: tl + dir * 0.09, c: 0.012 };
    for (const r of ROLES) P[m][r] = { l: rl + (rand() - 0.5) * 0.08, c: m === 'dark' ? 0.09 : 0.12, dh: 0 };
    for (const t of TINTS) P[m][t] = { l: tintl + (rand() - 0.5) * 0.02, c: 0.025 };
  }
  return P;
}
const clone = (p) => JSON.parse(JSON.stringify(p));
const KEYS = [...NEUTRALS, ...ROLES, ...TINTS];
function mutate(P, T) {
  const q = clone(P); const r = rand();
  if (r < 0.08) { const k = [...ROLES, 'neutral'][Math.floor(rand() * (ROLES.length + 1))]; const [a, b] = HUE_RANGE[k]; q.hue[k] = Math.max(a, Math.min(b, q.hue[k] + (rand() - 0.5) * 16 * T)); return q; }
  const m = process.env.MODE || MODES[Math.floor(rand() * 3)];
  if (r < 0.14) { const f = ['l', 'c', 'h'][Math.floor(rand() * 3)]; q[m].bg[f] += (rand() - 0.5) * (f === 'h' ? 10 : f === 'c' ? 0.006 : 0.01) * T; return q; }
  const k = KEYS[Math.floor(rand() * KEYS.length)]; const w = rand();
  if (w < 0.55) q[m][k].l = Math.max(0.02, Math.min(1, q[m][k].l + (rand() - 0.5) * 0.06 * T));
  else if (w < 0.92 || !ROLES.includes(k)) q[m][k].c = Math.max(0, Math.min(0.3, q[m][k].c + (rand() - 0.5) * 0.04 * T));
  else q[m][k].dh = Math.max(-8, Math.min(8, (q[m][k].dh || 0) + (rand() - 0.5) * 6 * T));
  return q;
}

if ((process.argv[1] || '').endsWith('spec.mjs')) {
  let cur = init(), ce = evaluate(cur), best = cur, be = ce;
  for (let i = 0; i < ITER; i++) {
    const T = process.env.POLISH ? 0.08 * (1 - i / ITER) + 0.01 : 1 - i / ITER + 0.03; const cand = mutate(cur, T); const e = evaluate(cand);
    if (e.cost < ce.cost || rand() < Math.exp((ce.cost - e.cost) / (T * 2))) { cur = cand; ce = e; }
    if (e.cost < be.cost) { best = cand; be = e; }
  }
  const rep = evaluate(best, true);
  console.log(JSON.stringify({ out: OUT, pen: +rep.pen.toFixed(3), bonus: +rep.bonus.toFixed(2), minLc: +rep.stats.minLc.toFixed(1), minCvdOver9: +rep.stats.minCvd.toFixed(2), issues: rep.issues }));
  writeFileSync(OUT.startsWith("/") ? OUT : new URL(`./${OUT}`, import.meta.url), JSON.stringify(best));
}
