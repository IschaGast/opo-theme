import { readFileSync, writeFileSync } from 'node:fs';
const [, , lf, df, hf, out] = process.argv;
const L = JSON.parse(readFileSync(lf)), D = JSON.parse(readFileSync(df)), H = JSON.parse(readFileSync(hf));
const hueOf = (P, m) => (P.hues && P.hues[m]) || P.hue;
const P = { hue: hueOf(L, 'light'), hues: { light: hueOf(L, 'light'), dark: hueOf(D, 'dark'), hc: hueOf(H, 'hc') }, light: L.light, dark: D.dark, hc: H.hc };
writeFileSync(out, JSON.stringify(P));
const { evaluate, build, MODES, NEUTRALS, ROLES, TINTS } = await import('./spec.mjs');
const { formatHex, oklch } = await import('culori');
const e = evaluate(P, true);
console.log('pen', e.pen.toFixed(3), 'minCvd over 9:', e.stats.minCvd.toFixed(2), '\nissues:', e.issues.join('; ') || 'none');
for (const m of MODES) { const v = build(P, m); const H2 = P.hues[m];
  console.log(`\n${m}  hues: ${ROLES.map(r => `${r} ${H2[r].toFixed(0)}`).join(', ')}`);
  console.log('  ' + ['bg', 'bgPanel', 'bgHover', ...NEUTRALS, ...ROLES, ...TINTS].map(k => `${k} ${formatHex(v[k])}`).join(' ')); }
