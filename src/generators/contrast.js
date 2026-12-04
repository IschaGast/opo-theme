/**
 * Opo Theme — Contrast Grid Generator
 * Output: a self-contained HTML page that shows every pair the build checks
 *
 * The data comes from the same functions as the build gate in validate.js,
 * so the page shows exactly what is enforced: every text and syntax color on
 * every background and tint, inverted fills, CVD distance between color
 * pairs and the ANSI colors. Each color is also simulated under
 * deuteranopia, protanopia and tritanopia, so the page can preview them.
 *
 * The page itself lives in src/contrast/template.html. This file writes
 * every variant out as static HTML, so the page works without JavaScript;
 * a small script only shows the chosen variant and simulates the chosen
 * vision, using the custom properties and simulations injected as JSON.
 */

import { readFileSync } from 'node:fs';
import { formatHex, parse } from 'culori';
import { ansiPairs, contrastPairs, cvdPairs, CVD_SIMULATIONS } from '../validate.js';
import { cssVariables, generateCssCombined } from './css.js';

const TEMPLATE = new URL('../contrast/template.html', import.meta.url);
const NAMES = { light: 'Light', dark: 'Dark', hc: 'High Contrast' };

// What each tinted background is (all are solid colors, see palette.js)
function backgroundNotes() {
  return {
    listSelection: 'list selection, drawn on bgPanel',
    textSelection: 'text selection',
    infoTint: 'info message',
    passTint: 'success message, added line',
    failTint: 'error message, removed line',
    warnTint: 'warning message, search match',
    neutralTint: 'neutral message',
  };
}

function variantData(variant, ansi, mode) {
  const hex = (group) => Object.fromEntries(Object.entries(variant[group]).map(([k, c]) => [k, formatHex(c)]));
  const { target, label, results } = contrastPairs(variant, mode);
  const ansiResult = ansiPairs(variant, ansi, mode);
  const round = (n) => Math.round(n * 100) / 100;

  return {
    name: `Opo ${NAMES[mode]}`,
    target,
    label,
    ui: hex('ui'),
    syntax: hex('syntax'),
    // The CVD pairs include the alert tints (tints.infoTint and so on)
    tints: hex('tints'),
    notes: backgroundNotes(),
    contrast: results.map(r => ({ ...r, ratio: round(r.ratio) })),
    cvd: cvdPairs(variant).map(p => ({ ...p, d: round(p.d) })),
    ansi: {
      colors: [...ansi.normal, ...ansi.bright].map(c => formatHex(c)),
      contrast: ansiResult.contrast.map(r => ({ ...r, ratio: round(r.ratio) })),
      cvd: ansiResult.cvd.map(r => ({ ...r, d: round(r.d) })),
    },
  };
}

// Simulated hex for every color in the data (also inside color-mix() values),
// per CVD type
export function simulations(data) {
  const all = new Set();
  JSON.stringify(data, (key, value) => {
    if (typeof value === 'string') for (const [hex] of value.matchAll(/#[0-9a-f]{6}/g)) all.add(hex);
    return value;
  });
  const sims = {};
  for (const [name, simulate] of Object.entries(CVD_SIMULATIONS)) {
    if (name === 'normal') continue;
    sims[name] = Object.fromEntries([...all].map(h => [h, formatHex(simulate(parse(h)))]));
  }
  return sims;
}

// High Contrast when the system asks for more contrast and no variant is chosen
const hcCss = (variants) => '@media (prefers-contrast: more) {\n  :root:not([data-mode]) {\n'
  + Object.entries(cssVariables(variants.hc, 'hc')).map(([k, v]) => `    ${k}: ${v};`).join('\n') + '\n  }\n}';

// ── Static page: every variant is written out in full ──

const esc = (text) => String(text).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const STYLE = { keyword: 'font-weight: 700; ', comment: 'font-style: italic; ' };
const ANSI_NAMES = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];
const VISIONS = { normal: 'Normal', deuteranopia: 'Deuteranopia', protanopia: 'Protanopia', tritanopia: 'Tritanopia' };
const VISION_SHORT = { normal: 'Normal', deuteranopia: 'Deuter.', protanopia: 'Protan.', tritanopia: 'Tritan.' };

function grade(ratio) {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'AA large';
  return 'Fail';
}

const tightest = (v, n = 5) => v.contrast.filter(r => r.kind === 'ui' || r.kind === 'syntax')
  .sort((a, b) => (a.lc - a.lcMin) - (b.lc - b.lcMin)).slice(0, n);

function cell(r, v, tight) {
  const classes = ['cell'];
  if (!r.ok) classes.push('fail');
  if (tight.has(r)) classes.push('tight');
  if (r.ratio - v.target >= 1) classes.push('roomy');
  const note = [tight.has(r) ? 'one of the 5 lowest' : '', r.ok ? '' : 'below target'].filter(Boolean).join(', ');
  return `<td class="${classes.join(' ')}" style="background: ${r.bgHex}; color: ${r.fgHex}">`
    + `<span class="sample" style="${STYLE[r.fg] || ''}" aria-hidden="true">Aa</span>`
    + `<span class="ratio">${r.ratio.toFixed(2)} <span class="grade">${r.ok ? grade(r.ratio) : 'Fail'}</span></span>`
    + `<span class="ratio">Lc ${r.lc.toFixed(0)}<span class="visually-hidden">, needs ${r.lcMin}</span></span>`
    + (note ? `<span class="visually-hidden">, ${note}</span>` : '') + '</td>';
}

const region = (label, inner) => `<div class="scroll" tabindex="0" role="region" aria-label="${esc(label)}">${inner}</div>`;
const swatch = (hex) => `<span class="swatch" style="background: ${hex}" aria-hidden="true"></span>`;

function stats(v) {
  const count = (list) => [list.filter(r => r.ok).length, list.length];
  const rows = [
    ['Contrast pairs at ' + v.label, count(v.contrast)],
    ['Color pairs apart under CVD', count(v.cvd)],
    ['ANSI checks', count([...v.ansi.contrast, ...v.ansi.cvd])],
  ];
  const lowest = Math.min(...v.contrast.map(r => r.ratio));
  const tight = tightest(v).map(r => `${r.fg} on ${r.bg} (Lc ${r.lc.toFixed(1)}, needs ${r.lcMin})`).join(', ');
  return [
    '<ul class="stats" role="list">',
    ...rows.map(([label, [ok, total]]) => `  <li class="stat ${ok === total ? 'ok' : 'bad'}"><b>${ok}/${total}</b><span>${esc(label)}${ok === total ? ', all pass' : ', some fail'}</span></li>`),
    `  <li class="stat"><b>${lowest.toFixed(2)}:1</b><span>Lowest ratio, target ${v.target}:1</span></li>`,
    '</ul>',
    `<p class="tightest">Closest to the target: ${esc(tight)}.</p>`,
  ].join('\n');
}

function grid(v, mode) {
  const main = v.contrast.filter(r => r.kind === 'ui' || r.kind === 'syntax');
  const bgs = [...new Set(main.map(r => r.bg))];
  const tight = new Set(tightest(v));
  const byPair = new Map(main.map(r => [r.fg + '|' + r.bg, r]));
  const hexOf = (key) => main.find(r => r.bg === key).bgHex;
  const head = '<thead><tr><th scope="col">Text ↓ / surface →</th>'
    + bgs.map(key => `<th scope="col">${swatch(hexOf(key))}${key}<small>${esc(v.notes[key] || hexOf(key))}</small></th>`).join('') + '</tr></thead>';
  // One table per group, so every header has data cells
  const tables = [['ui', 'Interface colors'], ['syntax', 'Syntax colors']].map(([kind, title]) => {
    const fgs = [...new Set(main.filter(r => r.kind === kind).map(r => r.fg))];
    return `<table><caption>${title}, ${esc(v.name)}</caption>${head}<tbody>`
      + fgs.map(fg => `<tr><th scope="row">${fg}<small>${(kind === 'ui' ? v.ui : v.syntax)[fg]}</small></th>`
        + bgs.map(bg => byPair.has(fg + '|' + bg) ? cell(byPair.get(fg + '|' + bg), v, tight) : '<td class="empty"><span class="visually-hidden">not checked</span></td>').join('') + '</tr>').join('')
      + '</tbody></table>';
  }).join('');
  return region(`Text on backgrounds, ${v.name}`, tables)
    + `\n<div class="legend"><span><i class="l-tight" aria-hidden="true"></i>5 lowest ratios in this variant</span><span><i class="l-fail" aria-hidden="true"></i>Below target (fails the build)</span>`
    + `<label class="check"><input type="checkbox" class="only-tight"> Fade everything with 1.0 or more headroom</label></div>`;
}

function inverted(v) {
  const inv = v.contrast.filter(r => r.kind === 'inverted');
  const none = new Set();
  return region(`Inverted fills, ${v.name}`, '<table><thead><tr><th scope="col">Text ↓ / fill →</th>'
    + inv.map(r => `<th scope="col">${swatch(r.bgHex)}${r.bg}<small>${r.bgHex}</small></th>`).join('')
    + `</tr></thead><tbody><tr><th scope="row">bg<small>${v.ui.bg}</small></th>${inv.map(r => cell(r, v, none)).join('')}</tr></tbody></table>`);
}

// Editor preview: [token, text] pairs; null is plain text
const CODE = [
  { tokens: [['comment', '// Every pair is checked at build time']] },
  { tokens: [['keyword', 'export'], [null, ' '], ['keyword', 'function'], [null, ' '], ['function', 'contrast'], [null, '(fg: '], ['type', 'Color'], [null, ', bg: '], ['type', 'Color'], [null, '): '], ['type', 'number'], [null, ' {']] },
  { bg: 'textSelection', tokens: [[null, '  '], ['keyword', 'const'], [null, ' ratio = '], ['function', 'wcag'], [null, '(fg, bg);']] },
  { bg: 'failTint', tag: '-', tokens: [[null, '  '], ['keyword', 'return'], [null, ' ratio > '], ['string', '"3"'], [null, ';']] },
  { bg: 'passTint', tag: '+', tokens: [[null, '  '], ['keyword', 'return'], [null, ' ratio >= '], ['match', 'target'], [null, ' ? ratio : '], ['function', 'fail'], [null, '('], ['string', '"too low"'], [null, ');']] },
  { bg: 'warnTint', tag: '!', tokens: [[null, '  '], ['comment', '// TODO: handle alpha']] },
  { tokens: [[null, '}']] },
];

function code(v) {
  const surface = (key) => v.contrast.find(r => r.bg === key).bgHex;
  const tagColor = { '-': v.ui.fail, '+': v.ui.pass, '!': v.ui.warn };
  const lines = CODE.map((line, i) => {
    const src = line.tokens.map(([token, text]) => token === 'match'
      ? `<span class="match" style="background: ${v.ui.warn}; color: ${v.ui.bg}">${esc(text)}</span>`
      : `<span style="${STYLE[token] || ''}color: ${token ? v.syntax[token] : v.ui.text}">${esc(text)}</span>`).join('');
    return `<span class="line" style="background: ${line.bg ? surface(line.bg) : v.ui.bg}">`
      + `<span class="gutter" style="color: ${v.ui.textFaint}; background: ${line.bg ? 'transparent' : v.ui.bgPanel}">${i + 1}</span>`
      + `<span class="tag" style="color: ${tagColor[line.tag] || v.ui.text}; font-weight: 700">${line.tag || ' '}</span>`
      + `<span class="src">${src}</span></span>`;
  });
  return `<pre class="code" tabindex="0" role="region" aria-label="Code sample, ${esc(v.name)}"><code>${lines.join('')}</code></pre>`;
}

function pairs(v, sims) {
  const hexOf = (path) => { const [group, key] = path.split('.'); return v[group][key]; };
  const see = (hex, vision) => vision === 'normal' ? hex : sims[vision][hex];
  return '<ul class="pairs" role="list">' + v.cvd.map(p => {
    const [a, b] = [hexOf(p.a), hexOf(p.b)];
    const scale = Math.max(p.min * 3, p.d);
    return `<li class="pair"><div class="head"><b>${p.a.split('.')[1]} / ${p.b.split('.')[1]}</b>`
      + `<span>ΔE ${p.d.toFixed(1)} <span class="muted">min ${p.min}</span></span></div>`
      + '<div class="visions" aria-hidden="true">' + Object.keys(VISIONS).map(vision =>
        `<div class="vision${vision === p.under ? ' worst' : ''}"><div class="chips"><div style="background: ${see(a, vision)}"></div><div style="background: ${see(b, vision)}"></div></div>${VISION_SHORT[vision]}</div>`).join('') + '</div>'
      + `<p class="visually-hidden">${p.ok ? 'Passes' : 'Fails'}; closest under ${VISIONS[p.under] || p.under}.</p>`
      + `<div class="bar${p.ok ? '' : ' fail'}" aria-hidden="true"><div style="width: ${Math.min(100, p.d / scale * 100).toFixed(1)}%"></div></div></li>`;
  }).join('') + '</ul>';
}

function ansi(v) {
  const byIndex = new Map();
  for (const r of v.ansi.contrast) {
    if (!byIndex.has(r.index)) byIndex.set(r.index, {});
    byIndex.get(r.index)[r.bg] = r;
  }
  const name = (i) => (i >= 8 ? 'bright ' : '') + ANSI_NAMES[i % 8];
  const mark = (res) => res.ok ? '' : ' ✗ below target';
  const slots = v.ansi.colors.map((hex, i) => {
    const r = byIndex.get(i);
    // Surface slots: the slot is the background, text slots are drawn on it
    if (!r.bg) {
      return `<li class="slot"><div style="background: ${hex}; color: ${v.ui.text}"><b>${i}</b>${name(i)} (surface)</div>`
        + Object.values(r).map(res => `<div style="background: ${hex}; color: ${res.fgHex}">${res.ratio.toFixed(2)} ${name(+res.bg.slice(4))} on it${mark(res)}</div>`).join('') + '</li>';
    }
    const line = (res, label) => `<div style="background: ${res.bgHex}; color: ${hex}">${res.ratio.toFixed(2)} ${label}${mark(res)}</div>`;
    return `<li class="slot"><div style="background: ${r.bg.bgHex}; color: ${hex}"><b>${i}</b>${name(i)}</div>${line(r.bg, 'on bg')}${line(r.terminalSelection, 'on selection')}</li>`;
  });
  const ok = v.ansi.cvd.filter(r => r.ok).length;
  const worst = [...v.ansi.cvd].sort((a, b) => a.d - b.d)[0];
  return `<ul class="ansi" role="list">${slots.join('')}</ul>`
    + `\n<p class="tightest">${ok}/${v.ansi.cvd.length} chromatic pairs (red to cyan, normal and bright) stay at least ΔE ${worst.min} apart under CVD. Closest: ${ANSI_NAMES[worst.i]} / ${ANSI_NAMES[worst.j]} (${worst.set}), ΔE ${worst.d.toFixed(1)}.</p>`;
}

function variantSection(v, mode, sims) {
  const id = (part) => `${mode}-${part}`;
  const section = (part, title, text, inner) => [
    `  <section aria-labelledby="${id('title')} ${id(part)}">`,
    `    <h3 id="${id(part)}">${title}</h3>`,
    `    <p>${text}</p>`,
    `    ${inner}`,
    '  </section>',
  ].join('\n');
  return [
    `<div class="variant" id="${mode}">`,
    `  <h2 id="${id('title')}">${esc(v.name)}</h2>`,
    `  ${stats(v)}`,
    section('grid', 'Text on backgrounds', 'Rows are text colors, columns are the surfaces they are drawn on, including selection and diff tints composited the way editors draw them. Each cell shows the WCAG 2 contrast ratio with the level it reaches, and the APCA contrast (Lc), proposed for WCAG 3. Body text and code need Lc 75 (High Contrast: Lc 90 for body text), secondary text Lc 60 (High Contrast: 75).', grid(v, mode)),
    section('inverted', 'Inverted fills', 'Where a tool lets the theme set the text color, selections and search matches are a solid color with background-colored text. The fill must also stand out from the background as a UI state (3:1, WCAG 1.4.11).', inverted(v)),
    section('code', 'In context', 'The same colors in an editor: syntax tokens, a selected line, added, removed and warning lines and a search match. Bold keywords and italic comments keep tokens apart without relying on color (WCAG 1.4.1).', code(v)),
    section('cvd', 'Distinguishable under color vision deficiency', 'Pairs that carry meaning must stay apart for everyone. Each pair is simulated for normal vision and full-strength deuteranopia, protanopia and tritanopia; the smallest CIEDE2000 distance of the four has to reach the minimum. Pairs that also differ in bold or italic may sit closer.', pairs(v, sims)),
    section('ansi', 'Terminal colors', 'The 16 ANSI colors on the terminal background and on the selection tint. White on light and black on dark are surfaces by convention, so they are checked with the opposite text colors drawn on them, as in reverse video and status bars.', ansi(v)),
    '</div>',
  ].join('\n');
}

export function generateContrastPage(variants, ansiSets) {
  const modes = {};
  for (const mode of Object.keys(variants)) {
    modes[mode] = variantData(variants[mode], ansiSets[mode], mode);
  }
  const vars = Object.fromEntries(Object.entries(variants).map(([mode, v]) => [mode, cssVariables(v, mode)]));
  const sims = simulations({ modes, vars });
  // Escape '<' so the JSON cannot close the script tag
  const data = JSON.stringify({ vars, sims }).replace(/</g, '\\u003c');
  const parts = {
    __OPO_CSS__: generateCssCombined(variants.light, variants.dark),
    __HC_CSS__: hcCss(variants),
    __VARIANTS__: Object.entries(modes).map(([mode, v]) => variantSection(v, mode, sims)).join('\n\n'),
    __OPO_DATA__: data,
  };
  return readFileSync(TEMPLATE, 'utf-8').replace(/__[A-Z_]+__/g, (key) => parts[key] ?? key);
}
