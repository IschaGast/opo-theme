/**
 * Opo Theme — Validator
 *
 * The build gate. Every check here must pass before any theme file is
 * written. Targets per variant (light and dark; hc in parentheses):
 *   - Contrast, WCAG 2: 4.5:1 (7:1) for all text, 3:1 for fills and borders
 *   - Contrast, APCA (WCAG 3 draft): Lc 75 for body text, code and the
 *     semantic colors (hc: Lc 90 for body text), Lc 60 (75) for secondary
 *     text, on every background and tint
 *   - Color vision: color pairs stay apart under deuteranopia, protanopia and
 *     tritanopia, with a margin of CVD_MARGIN above each minimum
 *   - Design: tints are visible, alert tints differ from each other, the
 *     text hierarchy is visible, semantic colors differ from body text
 * The research behind these targets is in research/README.md.
 */

import {
  differenceCiede2000, filterDeficiencyDeuter, filterDeficiencyProt,
  filterDeficiencyTrit, formatHex, oklch, wcagContrast,
} from 'culori';
import { apca, LC } from './apca.js';
import { focusBand, hues } from './palette.js';

const TEXT_KEYS = ['text', 'textMid', 'textFaint', 'accent', 'pass', 'fail', 'warn', 'neutral'];
const SYNTAX_KEYS = ['keyword', 'string', 'comment', 'type', 'function'];
const SURFACE_KEYS = ['bg', 'bgPanel', 'bgHover'];
const TINT_KEYS = ['listSelection', 'textSelection', 'infoTint', 'passTint', 'failTint', 'warnTint', 'neutralTint'];
const BG_KEYS = [...SURFACE_KEYS, ...TINT_KEYS];
// Secondary text: smaller steps down from body text, read less often
const SECONDARY = new Set(['ui.textMid', 'ui.textFaint', 'ui.neutral', 'syntax.comment']);
// Body text proper, held to the preferred level in hc
const BODY_TEXT = new Set(['ui.text', 'syntax.keyword']);
// Solid fills drawn with bg-colored text: the accent is the selection (body
// text on it), the others are badges and status fills (labels)
const INVERTED = { accent: 'body', warn: 'secondary', fail: 'secondary', pass: 'secondary' };

/**
 * The APCA level a foreground needs in a variant, by tier.
 */
export function lcTarget(path, mode) {
  if (SECONDARY.has(path)) return mode === 'hc' ? LC.body : LC.secondary;
  if (BODY_TEXT.has(path) && mode === 'hc') return LC.bodyPreferred;
  return LC.body;
}

/**
 * The tinted backgrounds of a variant: solid colors (palette.js). Tools
 * that draw them translucent use overlays that composite to these.
 */
export function tintedBackgrounds(variant) {
  return { ...variant.tints };
}

/**
 * Every foreground/background pair checked for a variant: text and syntax
 * colors on all surfaces and tints, plus inverted fills.
 * Returns { target, label, results }; each result has the WCAG ratio and
 * the APCA Lc with the level it needs.
 */
export function contrastPairs(variant, mode) {
  const target = mode === 'hc' ? 7.0 : 4.5;
  const label = mode === 'hc' ? 'AAA (7:1), APCA Lc 75-90' : 'AA (4.5:1), APCA Lc 60-75';
  const results = [];
  const backgrounds = { ...variant.ui, ...tintedBackgrounds(variant) };

  const pair = (kind, fg, bg, fgColor, bgColor, lcMin) => {
    const fgHex = formatHex(fgColor), bgHex = formatHex(bgColor);
    const ratio = wcagContrast(fgHex, bgHex);
    const lc = apca(fgHex, bgHex);
    results.push({ kind, fg, bg, fgHex, bgHex, ratio, lc, lcMin, ok: ratio >= target && lc >= lcMin });
  };

  for (const bgKey of BG_KEYS) {
    for (const key of TEXT_KEYS) pair('ui', key, bgKey, variant.ui[key], backgrounds[bgKey], lcTarget(`ui.${key}`, mode));
    for (const key of SYNTAX_KEYS) pair('syntax', key, bgKey, variant.syntax[key], backgrounds[bgKey], lcTarget(`syntax.${key}`, mode));
  }

  // Inverted: bg-colored text on a solid fill, which must also stand out
  // from the background as a UI state (3:1, WCAG 1.4.11; APCA Lc 45)
  const { bg } = variant.ui;
  for (const [key, tier] of Object.entries(INVERTED)) {
    const fill = variant.ui[key];
    const lcMin = tier === 'body' ? LC.body : LC.secondary;
    pair('inverted', 'bg', key, bg, fill, lcMin);
    const last = results[results.length - 1];
    last.ok = last.ok && wcagContrast(fill, bg) >= 3 && apca(fill, bg) >= LC.nonText;
  }
  // Borders and the focus ring (neutral, accent) against every surface
  for (const key of ['neutral', 'accent']) {
    for (const bgKey of SURFACE_KEYS) {
      const ratio = wcagContrast(variant.ui[key], variant.ui[bgKey]);
      const lc = apca(variant.ui[key], variant.ui[bgKey]);
      results.push({ kind: 'border', fg: key, bg: bgKey, fgHex: formatHex(variant.ui[key]), bgHex: formatHex(variant.ui[bgKey]),
        ratio, lc, lcMin: LC.nonText, ok: ratio >= 3 && lc >= LC.nonText });
    }
  }

  return { target, label, results };
}

/**
 * Validate contrast for a variant. Returns { passed, failed, report }.
 */
export function validateVariant(variant, mode) {
  const { label, results } = contrastPairs(variant, mode);
  const passed = results.filter(r => r.ok).length;
  const failed = results.length - passed;
  const minLcMargin = Math.min(...results.map(r => r.lc - r.lcMin));

  const lines = [`\n${mode.toUpperCase()} variant — Target: ${label}`];
  const failures = results.filter(r => !r.ok);
  for (const r of failures) {
    lines.push(`  FAIL ${r.fg} on ${r.bg}: ${r.fgHex} on ${r.bgHex} ${r.ratio.toFixed(2)}:1, Lc ${r.lc.toFixed(1)} (needs ${r.lcMin})`);
  }
  lines.push(`Contrast (${mode}): Passed: ${passed}  Failed: ${failed}  Total: ${results.length}  Smallest APCA margin: Lc ${minLcMargin.toFixed(1)}`);
  return { passed, failed, report: lines.join('\n') };
}

// Color vision: smallest CIEDE2000 distance over normal vision and
// full-strength deuteranopia, protanopia and tritanopia simulation
export const CVD_SIMULATIONS = {
  normal: (c) => c,
  deuteranopia: filterDeficiencyDeuter(1),
  protanopia: filterDeficiencyProt(1),
  tritanopia: filterDeficiencyTrit(1),
};
// Every minimum below is raised by this margin, so the theme still passes
// with some distance to spare (partial CVD, other displays, rounding)
export const CVD_MARGIN = 2;
const ANSI_CVD_MIN = 5;
const deltaE = differenceCiede2000();
const cvdDistance = (a, b) => {
  let worst = { d: Infinity };
  for (const [name, simulate] of Object.entries(CVD_SIMULATIONS)) {
    const d = deltaE(simulate(a), simulate(b));
    if (d < worst.d) worst = { d, name };
  }
  return worst;
};

const CVD_PAIRS = [
  // Roles: every pair of error (fail), warning (warn), success (pass) and
  // info (accent); this also covers the syntax pairs function, string and
  // type, which use these colors
  ['ui.pass', 'ui.fail', 9], ['ui.fail', 'ui.warn', 9], ['ui.accent', 'ui.pass', 9],
  ['ui.accent', 'ui.fail', 9], ['ui.accent', 'ui.warn', 9], ['ui.warn', 'ui.pass', 9],
  // Syntax pairs that also differ in bold (keyword) or italic (comment)
  ['syntax.keyword', 'syntax.type', 4.5], ['syntax.keyword', 'syntax.function', 4.5],
  ['syntax.keyword', 'syntax.string', 4.5],
  ['syntax.comment', 'syntax.type', 4.5], ['syntax.comment', 'syntax.function', 4.5],
  ['syntax.comment', 'syntax.string', 4.5],
  // Alert tints: an info, success, warning and error message look different
  // from each other even before the text is read. 3 (+2 margin), not more:
  // tints are kept calm (chroma 0.06 or less), and the label, the colored
  // edge and the colored title carry the meaning, with the role colors at 9
  ['tints.infoTint', 'tints.passTint', 3], ['tints.infoTint', 'tints.failTint', 3],
  ['tints.infoTint', 'tints.warnTint', 3], ['tints.passTint', 'tints.failTint', 3],
  ['tints.passTint', 'tints.warnTint', 3], ['tints.failTint', 'tints.warnTint', 3],
];
// Named hues (see palette.js) not listed above get the ANSI minimum
const huePaths = Object.values(hues);
huePaths.forEach((a, i) => huePaths.slice(i + 1).forEach((b) => {
  const listed = CVD_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  if (!listed) CVD_PAIRS.push([a, b, ANSI_CVD_MIN]);
}));

/**
 * The CVD distance for each pair in CVD_PAIRS, against its minimum plus
 * CVD_MARGIN.
 */
export function cvdPairs(variant) {
  const pick = (path) => { const [group, key] = path.split('.'); return variant[group][key]; };
  return CVD_PAIRS.map(([a, b, base]) => {
    const { d, name } = cvdDistance(pick(a), pick(b));
    const min = base + CVD_MARGIN;
    return { a, b, min, d, under: name, ok: d >= min };
  });
}

export function validateCvd(variant, mode) {
  const pairs = cvdPairs(variant);
  const failures = pairs.filter(p => !p.ok)
    .map(p => `${p.a} / ${p.b}: ${p.d.toFixed(1)} under ${p.under} (min ${p.min})`);
  const margin = Math.min(...pairs.map(p => p.d - p.min));
  const lines = [`CVD (${mode}): Passed: ${pairs.length - failures.length}  Failed: ${failures.length}  Smallest margin over minimum + ${CVD_MARGIN}: ${margin.toFixed(2)}`,
    ...failures.map(f => `  FAIL ${f}`)];
  return { passed: pairs.length - failures.length, failed: failures.length, report: lines.join('\n') };
}

/**
 * Design checks from the research spec: things that are not contrast but
 * decide whether the theme can be used without reading every word.
 * Returns a list of { what, value, min, ok } (normal-vision CIEDE2000).
 */
export function designChecks(variant, mode) {
  const { ui, syntax, tints } = variant;
  const out = [];
  const atLeast = (what, value, min) => out.push({ what, value, min, ok: value >= min });
  // Tints are visible against the surface they are drawn on
  const visible = { textSelection: 8, listSelection: 5 };
  for (const t of TINT_KEYS) atLeast(`${t} visible on bg`, deltaE(tints[t], ui.bg), visible[t] ?? 4);
  // Alert tints differ from each other under normal vision (CVD in CVD_PAIRS)
  const alerts = ['infoTint', 'passTint', 'failTint', 'warnTint'];
  alerts.forEach((a, i) => alerts.slice(i + 1).forEach(b => atLeast(`${a} / ${b} differ`, deltaE(tints[a], tints[b]), 8)));
  // and stay calm, so a page of messages does not shout
  for (const a of alerts) atLeast(`${a} calm (0.06 - chroma)`, 0.06 - oklch(tints[a]).c, 0);
  // Semantic colors are not mistaken for body or secondary text; the
  // accent (links, headings, eyebrows next to body text) needs to read as
  // blue at a glance
  for (const k of ['accent', 'pass', 'fail', 'warn']) {
    atLeast(`${k} differs from text`, deltaE(ui[k], ui.text), k === 'accent' ? 25 : 18);
    atLeast(`${k} differs from textMid`, deltaE(ui[k], ui.textMid), 8);
    atLeast(`${k} differs from comment`, deltaE(ui[k], syntax.comment), 8);
  }
  // Two-tone focus ring (WCAG 2.4.13): the outer ring (text) stands out
  // against every surface and tint, and the inner ring (bg) separates it
  // from solid fills (buttons, badges) and from the outer ring itself.
  // Non-text minimum: 3:1 and APCA Lc 45.
  const ring = (what, a, b) => { atLeast(`${what} (WCAG)`, wcagContrast(a, b), 3); atLeast(`${what} (APCA)`, Math.max(apca(a, b), apca(b, a)), LC.nonText); };
  for (const s of ['bg', 'bgPanel', 'bgHover']) ring(`focus ring on ${s}`, ui.text, ui[s]);
  for (const t of TINT_KEYS) ring(`focus ring on ${t}`, ui.text, tints[t]);
  for (const k of ['accent', 'pass', 'fail', 'warn']) ring(`focus gap on ${k} fill`, ui.bg, ui[k]);
  ring('focus gap vs ring', ui.bg, ui.text);
  ring('focus band vs ring', focusBand[mode], ui.text);
  atLeast('focus band visible on bg (CIEDE2000)', deltaE(focusBand[mode], ui.bg), 12);
  atLeast('focus band visible on bg (WCAG)', wcagContrast(focusBand[mode], ui.bg), 1.1);
  // A visible text hierarchy
  atLeast('textMid differs from text', deltaE(ui.text, ui.textMid), 6);
  atLeast('textFaint differs from textMid', deltaE(ui.textMid, ui.textFaint), 4);
  atLeast('comment differs from text', deltaE(ui.text, syntax.comment), 8);
  return out;
}

export function validateDesign(variant, mode) {
  const checks = designChecks(variant, mode);
  const failures = checks.filter(c => !c.ok).map(c => `${c.what}: ${c.value.toFixed(1)} (min ${c.min})`);
  const lines = [`Design (${mode}): Passed: ${checks.length - failures.length}  Failed: ${failures.length}`, ...failures.map(f => `  FAIL ${f}`)];
  return { passed: checks.length - failures.length, failed: failures.length, report: lines.join('\n') };
}

// ANSI slots that are surfaces by convention (white on light, black on
// dark). Instead of against the background, they are checked with the
// opposite text slots drawn on them, as in reverse video and status bars.
const ANSI_SURFACES = {
  light: { surfaces: [7, 15], text: [0, 8] },
  dark: { surfaces: [0], text: [7, 15] },
};

/**
 * The 16 ANSI colors against the terminal background and the selection
 * tint (WCAG and APCA), the surface slots with text drawn on them, and the
 * CVD distance between the six chromatic colors of each set.
 * Returns { target, contrast, cvd }.
 */
export function ansiPairs(variant, ansi, mode) {
  const target = mode === 'hc' ? 7.0 : 4.5;
  const { surfaces, text } = ANSI_SURFACES[mode === 'dark' ? 'dark' : 'light'];
  const backgrounds = { bg: variant.ui.bg, terminalSelection: variant.tints.textSelection };
  const all = [...ansi.normal, ...ansi.bright];
  const colors = all.map(c => formatHex(c));
  // Slots that hold a palette text color keep that color's tier
  const tierOf = (hex) => {
    for (const k of ['text', 'textMid', 'textFaint']) if (formatHex(variant.ui[k]) === hex) return lcTarget(`ui.${k}`, mode);
    return LC.body;
  };
  const contrast = [];
  const cvd = [];
  const push = (index, bgKey, fgHex, bgHex) => {
    const ratio = wcagContrast(fgHex, bgHex);
    const lc = apca(fgHex, bgHex);
    const lcMin = tierOf(fgHex);
    contrast.push({ index, bg: bgKey, fgHex, bgHex, ratio, lc, lcMin, ok: ratio >= target && lc >= lcMin });
  };

  colors.forEach((hex, i) => {
    if (surfaces.includes(i)) {
      for (const t of text) push(i, `ansi${t}`, colors[t], hex);
    } else {
      for (const [bgKey, bgColor] of Object.entries(backgrounds)) push(i, bgKey, hex, formatHex(bgColor));
    }
  });

  const min = ANSI_CVD_MIN + CVD_MARGIN;
  for (const set of ['normal', 'bright']) {
    for (let i = 1; i <= 6; i++) {
      for (let j = i + 1; j <= 6; j++) {
        const { d } = cvdDistance(ansi[set][i], ansi[set][j]);
        cvd.push({ set, i, j, d, min, ok: d >= min });
      }
    }
  }

  return { target, contrast, cvd };
}

export function validateAnsi(variant, ansi, mode) {
  const { contrast, cvd } = ansiPairs(variant, ansi, mode);
  const failures = [
    ...contrast.filter(r => !r.ok).map(r => `ANSI ${r.index} with ${r.bg}: ${r.fgHex} on ${r.bgHex} ${r.ratio.toFixed(2)}:1, Lc ${r.lc.toFixed(1)} (needs ${r.lcMin})`),
    ...cvd.filter(r => !r.ok).map(r => `ANSI ${r.set} ${r.i} / ${r.j}: CIEDE2000 ${r.d.toFixed(1)} under CVD (min ${r.min})`),
  ];
  const passed = contrast.length + cvd.length - failures.length;
  const lines = [`ANSI (${mode}): Passed: ${passed}  Failed: ${failures.length}`, ...failures.map(f => `  FAIL ${f}`)];
  return { passed, failed: failures.length, report: lines.join('\n') };
}

/**
 * Validate all variants and print the combined report.
 * Returns true if everything passes.
 */
export function validateAll(variants, ansiSets = {}) {
  let allPassed = true;
  const run = (fn, ...args) => { const { failed, report } = fn(...args); console.log(report); if (failed > 0) allPassed = false; };
  for (const [mode, variant] of Object.entries(variants)) run(validateVariant, variant, mode);
  for (const [mode, variant] of Object.entries(variants)) run(validateCvd, variant, mode);
  for (const [mode, variant] of Object.entries(variants)) run(validateDesign, variant, mode);
  for (const [mode, ansi] of Object.entries(ansiSets)) run(validateAnsi, variants[mode], ansi, mode);
  return allPassed;
}
