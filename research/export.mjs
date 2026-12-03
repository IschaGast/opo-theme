// Write the search results into src/palette.js and src/ansi.js, between the
// GENERATED markers. Every color is stored as OKLCH with enough precision
// that it converts back to the exact hex the search evaluated.
// Usage: node research/export.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { formatHex, oklch, parse } from 'culori';
import { build, MODES } from './spec.mjs';

const here = (p) => new URL(p, import.meta.url);
const P = JSON.parse(readFileSync(here('./results/palette.json')));

// Exact OKLCH for a hex color, checked to convert back to the same hex
function exact(hex) {
  const o = oklch(parse(hex));
  const v = { l: +o.l.toFixed(6), c: +o.c.toFixed(6), h: +(o.h ?? 0).toFixed(4) };
  const back = formatHex({ mode: 'oklch', ...v });
  if (back !== hex) throw new Error(`${hex} does not round-trip (${back})`);
  return v;
}
const line = (key, hex, note = '') =>
  `      ${(key + ':').padEnd(14)}{ mode: 'oklch', l: ${exact(hex).l.toFixed(6)}, c: ${exact(hex).c.toFixed(6)}, h: ${exact(hex).h.toFixed(4).padStart(9)} },  // ${hex}${note ? ' ' + note : ''}`;

// Spec names (research) to theme names (generators)
const UI = [['bg', 'bg'], ['bgPanel', 'bgPanel'], ['bgHover', 'bgHover'], ['text', 'text'], ['textMid', 'textMid'],
  ['textFaint', 'textFaint'], ['accent', 'info', 'info'], ['pass', 'success', 'success'], ['fail', 'error', 'error'],
  ['warn', 'warning', 'warning'], ['neutral', 'textMid', 'borders, = textMid']];
const SYNTAX = [['keyword', 'text', '= text, bold'], ['type', 'warning', '= warning'], ['comment', 'comment', 'italic'],
  ['function', 'info', '= info'], ['string', 'success', '= success']];
const TINTS = [['listSelection', 'listSelection'], ['textSelection', 'selection'], ['infoTint', 'infoTint'],
  ['passTint', 'successTint'], ['failTint', 'errorTint'], ['warnTint', 'warningTint'], ['neutralTint', 'neutralTint']];

const hexes = {};
const blocks = MODES.map((m) => {
  const v = Object.fromEntries(Object.entries(build(P, m)).map(([k, c]) => [k, formatHex(c)]));
  hexes[m] = v;
  const group = (name, rows) => [`    ${name}: {`, ...rows.map(([k, src, note]) => line(k, v[src], note)), '    },'];
  return [`  ${m}: {`, ...group('ui', UI), ...group('syntax', SYNTAX), ...group('tints', TINTS), '  },'].join('\n');
});
const palette = `export const palettes = {\n${blocks.join('\n')}\n};`;

// ANSI: chromatic colors from the ANSI search, the other slots are palette colors
const ansiBlocks = MODES.map((m) => {
  const a = JSON.parse(readFileSync(here(`./results/ansi-${m}.json`))).hexes;
  const v = hexes[m];
  const names = ['red', 'green', 'yellow', 'blue', 'magenta', 'cyan'];
  const [n0, n7, b8, b15] = m === 'dark'
    ? [[v.bgHover, 'black, surface = bgHover'], [v.textMid, 'white = textMid'], [v.textFaint, 'bright black = textFaint'], [v.text, 'bright white = text']]
    : [[v.text, 'black = text'], [v.bgHover, 'white, surface = bgHover'], [v.textFaint, 'bright black = textFaint'], [v.bgPanel, 'bright white, surface = bgPanel']];
  const rows = (list) => list.map(([hex, note]) => line('', hex, note).replace(/^ {6}\S*\s*/, '      '));
  return [`  ${m}: {`, '    normal: [',
    ...rows([n0, ...a.normal.map((h, i) => [h, `${i + 1} ${names[i]}`]), n7]),
    '    ],', '    bright: [',
    ...rows([b8, ...a.bright.map((h, i) => [h, `${i + 9} bright ${names[i]}`]), b15]),
    '    ],', '  },'].join('\n');
});
const ansi = `export const ansi = {\n${ansiBlocks.join('\n')}\n};`;

for (const [file, body] of [['../src/palette.js', palette], ['../src/ansi.js', ansi]]) {
  const src = readFileSync(here(file), 'utf8');
  if (!/\/\/ BEGIN GENERATED[\s\S]*\/\/ END GENERATED/.test(src)) throw new Error(`no GENERATED markers in ${file}`);
  const out = src.replace(/(\/\/ BEGIN GENERATED[^\n]*\n)[\s\S]*?(\/\/ END GENERATED)/, `$1${body}\n$2`);
  writeFileSync(here(file), out);
  console.log('wrote', file.slice(3));
}
