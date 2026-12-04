/**
 * Opo Theme — Project Site Generator
 * Output: a self-contained home page for the theme (dist/site/index.html)
 *
 * The page shows live previews of an editor and a terminal, the build-time
 * checks, the palette per variant with OKLCH values and contrast, and the
 * supported apps with links to their files and install instructions. All
 * colors come from the variants, so the page cannot drift from the themes.
 * The contrast grid is published next to it at contrast/.
 *
 * The page itself lives in src/site/template.html. This file writes its
 * content as static HTML, so it works without JavaScript; the previews use
 * Opo's custom properties (opo.css, inlined), and a small script only
 * switches those to the chosen variant and color vision.
 */

import { readFileSync } from 'node:fs';
import { formatHex, wcagContrast } from 'culori';
import { hues } from '../palette.js';
import { ansiPairs, contrastPairs, cvdPairs, designChecks } from '../validate.js';
import { simulations } from './contrast.js';
import { cssVariables, generateCssCombined } from './css.js';
import { generateRaycastLink, generateRaycastTheme } from './raycast.js';
import { slackStrings } from './slack.js';
import { generateWindowsTerminal } from './windows-terminal.js';

const TEMPLATE = new URL('../site/template.html', import.meta.url);
const REPO = 'https://github.com/IschaGast/opo-theme';
const NAMES = { light: 'Opo Light', dark: 'Opo Dark', hc: 'Opo High Contrast' };

const RAW = 'https://raw.githubusercontent.com/IschaGast/opo-theme/main';
const VERSION = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf-8')).version;
const MODE_KEYS = ['light', 'dark', 'hc'];
const perMode = (fn) => Object.fromEntries(MODE_KEYS.map(mode => [mode, fn(mode)]));

// Shell command that downloads the three variant files of a tool into a folder
function fetchVariants(folder, file) {
  return `mkdir -p ${folder} && cd ${folder} && for v in light dark hc; do curl -fsSLO ${RAW}/${file}; done`;
}
const GHOSTTY_COPY = [
  { label: 'install command', value: fetchVariants('~/.config/ghostty/themes', 'dist/ghostty/opo-$v') },
  { label: 'config line', value: 'theme = dark:opo-dark,light:opo-light' },
];

// Download buttons, one per variant, for files copied into the site by build.js
const VARIANT_FILES = { light: 'Opo Light', dark: 'Opo Dark', hc: 'Opo High Contrast' };
const downloads = (tool, ext) => MODE_KEYS.map(mode => ({ mode, href: `downloads/${tool}/${VARIANT_FILES[mode]}.${ext}` }));

// Supported apps, grouped. `readme` is the README heading with the install
// steps, `files` the folder in dist/. `copy` lists values with a copy button:
// one button per value, per variant (`each`), or for the selected variant
// (`byMode` without `each`). `download` lists a file per variant.
function apps(variants, ansiSets) {
  const schemes = generateWindowsTerminal(variants, ansiSets).trim().replace(/^\[\n|\n\]$/g, '');
  return [
    ['Editors', [
      { name: 'VS Code', files: 'dist/vscode', readme: 'VS Code', how: 'Install the extension folder or a packaged .vsix.' },
      { name: 'Zed', files: 'dist/zed', readme: 'Zed', how: 'Run the install command, then pick Opo in the theme selector.',
        copy: [{ label: 'install command', value: `mkdir -p ~/.config/zed/themes && curl -fsSL ${RAW}/dist/zed/opo.json -o ~/.config/zed/themes/opo.json` }] },
      { name: 'JetBrains', files: 'dist/jetbrains', readme: 'JetBrains (IntelliJ, WebStorm, etc.)', how: 'Download a scheme, then import it under Settings > Editor > Color Scheme.', download: downloads('jetbrains', 'icls') },
      { name: 'Neovim', files: 'dist/neovim/opo.nvim', readme: 'Neovim', how: 'Add opo.nvim with your plugin manager, then :colorscheme opo.' },
    ]],
    ['Terminals', [
      { name: 'Ghostty', files: 'dist/ghostty', readme: 'Ghostty', how: 'Run the install command and add the config line to ~/.config/ghostty/config.', copy: GHOSTTY_COPY },
      { name: 'cmux', files: 'dist/ghostty', readme: 'cmux', how: 'Reads the Ghostty config: install the Ghostty themes and add the config line.', copy: GHOSTTY_COPY },
      { name: 'Alacritty', files: 'dist/alacritty', readme: 'Alacritty', how: 'Run the install command and add the import to alacritty.toml.',
        copy: [
          { label: 'install command', value: fetchVariants('~/.config/alacritty/themes', 'dist/alacritty/opo-$v.toml') },
          { label: 'import', byMode: perMode(mode => `[general]\nimport = ["~/.config/alacritty/themes/opo-${mode}.toml"]`) },
        ] },
      { name: 'iTerm2', files: 'dist/iterm', readme: 'iTerm2', how: 'Download a preset and double-click it, or import it under Settings > Profiles > Colors.', download: downloads('iterm', 'itermcolors') },
      { name: 'Windows Terminal', files: 'dist/windows-terminal', readme: 'Windows Terminal', how: 'Paste the schemes into the schemes array of settings.json.',
        copy: [{ label: 'schemes', value: schemes }] },
      { name: 'Warp', files: 'dist/warp', readme: 'Warp', how: 'Run the install command, then pick Opo under Appearance > Themes.',
        copy: [{ label: 'install command', value: fetchVariants('~/.warp/themes', 'dist/warp/opo-$v.yaml') }] },
    ]],
    ['Apps', [
      { name: 'Raycast', files: 'dist/raycast', readme: 'Raycast', how: 'Add with one click (needs Raycast Pro), then pick it under Appearance.', raycast: true },
      { name: 'Firefox', files: 'dist/firefox', readme: 'Firefox', how: 'One add-on that follows the Firefox light/dark setting.' },
      { name: 'Slack', files: 'dist/slack', readme: 'Slack', how: 'Copy the colors, then in Slack: Preferences > Appearance > Custom theme > Import.',
        copy: [{ label: 'colors', each: true, byMode: perMode(mode => slackStrings(variants[mode], mode).theme) }] },
      { name: 'Bear', files: 'dist/bear', readme: 'Bear', how: 'Replaces one of Bear\u2019s bundled themes, as Bear only lists its own.' },
      { name: 'Typora', files: 'dist/typora', readme: 'Typora', how: 'Run the install command, restart Typora and pick Opo from the Themes menu.',
        copy: [{ label: 'install command', value: fetchVariants('~/Library/"Application Support"/abnerworks.Typora/themes', 'dist/typora/opo-$v.css') }] },
    ]],
    ['Design', [
      { name: 'macOS colors', files: 'dist/macos', readme: 'macOS color picker', how: 'Download a palette into ~/Library/Colors, then pick it in the color picker of any Mac app.', download: downloads('macos', 'clr') },
      { name: 'Adobe', files: 'dist/adobe', readme: 'Adobe (Illustrator, Photoshop, InDesign)', how: 'Download swatches, then open them from the Swatches panel menu.', download: downloads('adobe', 'ase') },
      { name: 'Figma', files: 'dist/figma', readme: 'Figma', how: 'Download the tokens, then import them as variables, one file per mode.', download: downloads('figma', 'tokens.json') },
    ]],
    ['Slides and web', [
      { name: 'iA Presenter', files: 'dist/ia-presenter', readme: 'iA Presenter', how: 'A custom theme folder with light and dark presets.' },
      { name: 'Slidev', files: 'dist/slidev', readme: 'Slidev', how: 'A local Slidev theme: theme: ./path/to/dist/slidev.' },
      { name: 'CSS', files: 'dist/css', readme: 'CSS', how: 'Link opo.css for automatic light and dark, then use the --opo- custom properties.',
        copy: [{ label: 'link tag', value: `<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/IschaGast/opo-theme@v${VERSION}/dist/css/opo.css">` }] },
      { name: 'npm package', files: 'dist/json', readme: 'Use in another project', how: 'Install from GitHub, then import the CSS in a bundler or read opo.json.',
        copy: [
          { label: 'install command', value: `npm install "github:IschaGast/opo-theme#semver:^${VERSION}"` },
          { label: 'CSS import', value: '@import "opo-theme/dist/css/opo-light.css";' },
        ] },
    ]],
  ];
}

// GitHub's heading anchor for a README heading
function anchor(heading) {
  return heading.toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s/g, '-');
}

// Escape text for HTML content and attribute values
const esc = (text) => String(text).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const indent = (lines, n) => lines.map(line => ' '.repeat(n) + line).join('\n');

const oklchText = (color) => {
  const [l, c, h] = [color.l, color.c, color.h || 0].map((n, i) => Number(n.toFixed(i === 2 ? 1 : 3)));
  return `oklch(${l} ${c} ${h})`;
};

// Every check the build enforces, per variant
function stats(variant, ansi, mode) {
  const count = (list) => list.length;
  const ansiResult = ansiPairs(variant, ansi, mode);
  return {
    contrast: count(contrastPairs(variant, mode).results),
    all: count(contrastPairs(variant, mode).results) + count(cvdPairs(variant))
      + count(designChecks(variant, mode)) + count([...ansiResult.contrast, ...ansiResult.cvd]),
  };
}

// High Contrast when the system asks for more contrast and no variant is chosen
const hcCss = (variants) => '@media (prefers-contrast: more) {\n  :root:not([data-mode]) {\n'
  + Object.entries(cssVariables(variants.hc, 'hc')).map(([k, v]) => `    ${k}: ${v};`).join('\n') + '\n  }\n}';

// ── Previews ──

// Code samples: {x:text} is a token, x = k(eyword) t(ype) c(omment) f(unction) s(tring)
const FILES = [
  { name: 'contrast.ts', selected: 5, lines: [
    '{c:// Every pair is checked at build time}',
    '{k:import} { wcagContrast } {k:from} {s:"culori"};',
    '',
    '{k:interface} {t:Pair} {',
    '  fg: {t:string};',
    '  bg: {t:string};',
    '}',
    '',
    '{k:export} {k:function} {f:passes}(p: {t:Pair}, min = {s:4.5}) {',
    '  {k:return} {f:wcagContrast}(p.fg, p.bg) >= min;',
    '}',
  ] },
  { name: 'card.css', selected: 6, lines: [
    '{c:/* One import, light and dark follow the system */}',
    '{k:@import} {s:"opo-theme/dist/css/opo.css"};',
    '',
    '{t:.card} {',
    '  {t:background}: {f:var}(--opo-bg-panel);',
    '  {t:border}: {s:1px} solid {f:var}(--opo-border);',
    '  {t:color}: {f:var}(--opo-text);',
    '}',
    '',
    '{t:.card} {t:a}{t::hover} {',
    '  {t:color}: {f:var}(--opo-link);',
    '}',
  ] },
];

const tokens = (line) => esc(line).replace(/\{([ktcfs]):([^}]*)\}/g, '<span class="$1">$2</span>');
const DOTS = '<div class="dots" aria-hidden="true"><i style="background: var(--opo-fail)"></i><i style="background: var(--opo-warn)"></i><i style="background: var(--opo-pass)"></i></div>';

function previews(contrastTotal) {
  const tree = [['src/', 0], ['generators/', 1], ...FILES.map(f => [f.name, 1, f.name]), ['palette.js', 1], ['README.md', 0]];
  const editor = [
    '<figure class="window" aria-label="Editor preview">',
    `  <div class="bar">${DOTS}`,
    '    <div class="files" role="group" aria-label="Open file">',
    ...FILES.map(f => `      <button type="button" data-file="${f.name}" aria-pressed="false" hidden>${f.name}</button>`),
    '    </div>',
    '  </div>',
    '  <div class="editor">',
    '    <ul class="tree" aria-label="Project files">',
    ...tree.map(([name, depth, file]) => `      <li${file ? ` data-file="${file}"` : ''}${depth ? ' style="padding-left: 28px"' : ''}>${name}</li>`),
    '    </ul>',
    '    <div>',
    ...FILES.map(f => `      <pre class="code" data-file="${f.name}" tabindex="0" role="region" aria-label="${f.name}"><code>`
      + f.lines.map((line, i) => `<span class="line${i + 1 === f.selected ? ' selected' : ''}">${tokens(line)}</span>`).join('')
      + '</code></pre>'),
    '    </div>',
    '  </div>',
    '  <div class="status"><span>main</span><span class="err">0 errors</span><span class="warn">0 warnings</span><span>UTF-8</span></div>',
    '</figure>',
  ];
  const prompt = '<span class="a4 bold">~/opo-theme</span> <span class="a5">main</span> <span class="a2 arrow" aria-hidden="true"></span> ';
  const terminal = [
    '<figure class="window" aria-label="Terminal preview">',
    `  <div class="bar">${DOTS}zsh</div>`,
    '  <pre class="terminal" tabindex="0" role="region" aria-label="Terminal output">' + [
      `${prompt}npm run build`,
      '<span class="a8">Validating contrast, color vision and design...</span>',
      `<span class="a2 check" aria-hidden="true"></span> ${contrastTotal} contrast checks pass`,
      '<span class="a2 check" aria-hidden="true"></span> WCAG 2 and APCA for every pair',
      '<span class="a3 bold">!</span> <span class="a3">dist/ is out of date</span>',
      '',
      `${prompt}git status --short`,
      '<span class="a1"> M</span> src/palette.js',
      '<span class="a2">A </span> src/generators/site.js',
      '<span class="a1">??</span> notes.md',
      '',
      `${prompt}ls`,
      'build.js  <span class="a4 bold">dist/  docs/  src/</span>',
      `${prompt}<span class="cursor" aria-hidden="true"> </span>`,
    ].join('\n') + '</pre>',
    '</figure>',
  ];
  return indent([...editor, ...terminal], 6);
}

// ── How it is built ──

function principles(checks, modes) {
  const target = (mode) => `${NAMES[mode]} ${modes[mode].label}`;
  const cards = [
    ['Colorblind-safe', 'Error, warning, success and info, their message tints and the syntax colors stay apart under deuteranopia, protanopia and tritanopia, with a margin above the minimum.'],
    ['WCAG 2 and APCA', 'Every color is defined in OKLCH and meets WCAG 2 and APCA, the contrast method proposed for WCAG 3 (still a draft): Lc 75 for body text and code in every variant, Lc 90 for body text in High Contrast.'],
    [`<span class="big">${checks}</span> checks at build time`, `Contrast (WCAG and APCA), color vision distance, design checks and terminal colors for all three variants. ${target('light')}; ${target('dark')}; ${target('hc')}. The build fails if any pair drops below.`,
      '<a href="contrast/" data-contrast-link>Open the contrast grid</a>'],
    ['More than color', 'Bold keywords and italic comments keep tokens apart without relying on color (WCAG 1.4.1), and every message has a label next to its color.'],
  ];
  return indent([
    '<ul class="principles">',
    ...cards.map(([title, text, link]) => `  <li class="card"><h3>${title}</h3><p>${text}</p>${link ? `<p>${link}</p>` : ''}</li>`),
    '</ul>',
  ], 4);
}

// ── The values ──

const UI_ROLES = [
  ['bg', 'Background', 'Editor and page'], ['bgPanel', 'Panel', 'Sidebars, inputs'], ['bgHover', 'Hover', 'Hover, inactive tabs'],
  ['text', 'Text', 'Body text'], ['textMid', 'Text mid', 'Secondary text'], ['textFaint', 'Text faint', 'Line numbers, hints'],
  ['accent', 'Accent / info', 'Links, focus, selection'], ['pass', 'Success', 'Passed, added (pass)'], ['fail', 'Error', 'Errors, removed (fail)'],
  ['warn', 'Warning', 'Warnings (warn)'], ['neutral', 'Neutral', 'Borders, muted UI'],
];
const HUE_ROLES = [
  ['blue', 'Blue', 'Accent, info, functions'], ['green', 'Green', 'Success, strings'],
  ['amber', 'Amber', 'Warning, types'], ['red', 'Red', 'Error'],
];
const SYNTAX_ROLES = [
  ['keyword', 'Keyword', 'Text, bold'], ['type', 'Type', 'Amber'], ['comment', 'Comment', 'Italic'],
  ['function', 'Function', 'Blue'], ['string', 'String', 'Green'],
];
const BG_KEYS = ['bg', 'bgPanel', 'bgHover'];
const ANSI_NAMES = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];
const ANSI_AS = ['', 'error', 'success', 'warning', 'info', '', '', ''];

const swatch = (hex) => `<span class="swatch" data-hex="${hex}" style="background: ${hex}" aria-hidden="true"></span>`;
const cell = (mode, hex, lines) => `<td class="m-${mode}"><div class="swatch-cell">${swatch(hex)}<span><span class="mono">${hex}</span>${lines.map(l => `<small>${l}</small>`).join('')}</span></div></td>`;
const head = (first) => `<thead><tr><th scope="col">${first}</th>${MODE_KEYS.map(mode => `<th scope="col" class="m-${mode}">${NAMES[mode]}</th>`).join('')}</tr></thead>`;

function paletteTable(variants) {
  // Named hues resolve to their role color, as a third group
  const color = (mode, group, key) => {
    if (group !== 'hues') return variants[mode][group][key];
    const [g, k] = hues[key].split('.');
    return variants[mode][g][k];
  };
  // One table per group, so every header has data cells
  const tables = [['hues', 'Hues', HUE_ROLES], ['ui', 'Interface roles', UI_ROLES], ['syntax', 'Syntax', SYNTAX_ROLES]].map(([group, title, roles]) => [
    '<table>',
    `  <caption>${title}</caption>`,
    `  ${head('Role')}`,
    '  <tbody>',
    ...roles.map(([key, name, note]) => `  <tr><th scope="row">${name}<small>${note}</small></th>` + MODE_KEYS.map(mode => {
      const c = color(mode, group, key);
      const hex = formatHex(c);
      const ratio = wcagContrast(hex, formatHex(variants[mode].ui.bg));
      return cell(mode, hex, [oklchText(c), BG_KEYS.includes(key) ? 'background' : `${ratio.toFixed(2)}:1 on bg`]);
    }).join('') + '</tr>'),
    '  </tbody>',
    '</table>',
  ]).flat();
  return indent([
    '<div class="scroll" tabindex="0" role="region" aria-label="Color values per variant">',
    ...tables.map(line => '  ' + line),
    '</div>',
  ], 4);
}

function ansiTable(ansiSets) {
  const all = (mode) => [...ansiSets[mode].normal, ...ansiSets[mode].bright].map(c => formatHex(c));
  const rows = all('light').map((_, i) => {
    const slot = i % 8;
    const name = `${i} ${i >= 8 ? 'bright ' : ''}${ANSI_NAMES[slot]}`;
    const note = ANSI_AS[slot] ? `<small>${ANSI_AS[slot]}</small>` : '';
    return `    <tr><th scope="row">${name}${note}</th>` + MODE_KEYS.map(mode => cell(mode, all(mode)[i], [])).join('') + '</tr>';
  });
  return indent([
    '<div class="scroll" tabindex="0" role="region" aria-labelledby="ansi-title">',
    '  <table>',
    '    <caption>The 16 terminal colors</caption>',
    `    ${head('Color')}`,
    '    <tbody>',
    ...rows,
    '    </tbody>',
    '  </table>',
    '</div>',
  ], 4);
}

// ── Get Opo ──

function appList(variants, ansiSets) {
  let n = 0;
  const copyBlock = (label, value) => {
    const id = `copy-${++n}`;
    return [`<details><summary>Show the ${esc(label)}</summary><pre id="${id}" tabindex="0">${esc(value)}</pre>`
      + `<button type="button" class="button small" data-copy="${id}" data-label="${esc(label)}" hidden>Copy the ${esc(label)}</button></details>`];
  };
  const app = (a) => {
    const lines = [`<li class="app">`, `  <h4>${esc(a.name)}</h4>`, `  <p>${esc(a.how)}</p>`];
    if (a.raycast) lines.push(`  <div class="row">${MODE_KEYS.map(mode => `<a class="button small" href="${esc(generateRaycastLink(generateRaycastTheme(variants[mode], ansiSets[mode], mode)))}">Add ${NAMES[mode]}</a>`).join('')}</div>`);
    if (a.download) lines.push(`  <div class="row">${a.download.map(({ mode, href }) => `<a class="button small" href="${esc(encodeURI(href))}" download>Download ${NAMES[mode]}</a>`).join('')}</div>`);
    if (a.copy) {
      for (const item of a.copy) {
        if (!item.byMode) lines.push(...copyBlock(item.label, item.value).map(l => '  ' + l));
        else for (const mode of MODE_KEYS) lines.push(...copyBlock(`${item.label} for ${NAMES[mode]}`, item.byMode[mode]).map(l => '  ' + l));
      }
      lines.push('  <p class="copied" role="status"></p>');
    }
    lines.push(`  <ul class="links"><li><a href="${REPO}/tree/main/${a.files}">Files<span class="visually-hidden"> for ${esc(a.name)}</span></a></li>`
      + (a.readme ? `<li><a href="${REPO}#${anchor(a.readme)}">Install guide<span class="visually-hidden"> for ${esc(a.name)}</span></a></li>` : '') + '</ul>');
    lines.push('</li>');
    return lines;
  };
  return indent(apps(variants, ansiSets).flatMap(([group, list]) => [
    `<h3 class="group-title">${group}</h3>`,
    '<ul class="apps">',
    ...list.flatMap(app).map(l => '  ' + l),
    '</ul>',
  ]), 4);
}

export function generateSite(variants, ansiSets) {
  const modes = Object.fromEntries(MODE_KEYS.map(mode => [mode, { ...contrastPairs(variants[mode], mode), ...stats(variants[mode], ansiSets[mode], mode) }]));
  const sum = (key) => MODE_KEYS.reduce((n, mode) => n + modes[mode][key], 0);

  // Custom properties per variant: Opo's own and the 16 terminal colors
  const ansiVars = (mode) => Object.fromEntries([...ansiSets[mode].normal, ...ansiSets[mode].bright].map((c, i) => [`--ansi-${i}`, formatHex(c)]));
  const vars = perMode(mode => ({ ...cssVariables(variants[mode], mode), ...ansiVars(mode) }));
  const block = (mode) => Object.entries(ansiVars(mode)).map(([k, v]) => `${k}: ${v};`).join(' ');
  const ansiCss = `:root { ${block('light')} }\n@media (prefers-color-scheme: dark) {\n  :root { ${block('dark')} }\n}`;

  // Escape '<' so the JSON cannot close the script tag
  const data = JSON.stringify({ vars, sims: simulations({ vars }) }).replace(/</g, '\\u003c');
  const parts = {
    __OPO_CSS__: generateCssCombined(variants.light, variants.dark),
    __HC_CSS__: hcCss(variants),
    __ANSI_CSS__: ansiCss,
    __PREVIEWS__: previews(sum('contrast')),
    __PRINCIPLES__: principles(sum('all'), modes),
    __PALETTE__: paletteTable(variants),
    __ANSI__: ansiTable(ansiSets),
    __APPS__: appList(variants, ansiSets),
    __REPO__: REPO,
    __OPO_DATA__: data,
  };
  return readFileSync(TEMPLATE, 'utf-8').replace(/__[A-Z_]+__/g, (key) => parts[key] ?? key);
}
