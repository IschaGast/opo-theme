/**
 * Opo Theme — CSS Custom Properties Generator
 * Output: per-variant CSS files + combined with prefers-color-scheme
 *
 * Two layers, as in current themes and design systems:
 *   Hues       --opo-blue, --opo-green, --opo-amber, --opo-red (palette.js)
 *   Base       --opo-bg, --opo-text, --opo-accent, ...  surfaces and text
 *   Roles      --opo-error, --opo-warning, --opo-success, --opo-info, with
 *              -bg tints, plus border, focus, link, selection, code, shadow
 *   Severity   --opo-severity-critical, -major, -minor
 * Every text color is validated on every background and tint (validate.js),
 * so any foreground variable may be used on any background variable. The
 * -bg tints are solid colors, the exact composites the build validates, so
 * they hold their contrast on any surface (a transparent tint over a panel
 * would be darker than the one that was checked).
 */

import { formatHex } from 'culori';
import { elevation, focusBand, hues, roles, severity } from '../palette.js';
import { tintedBackgrounds } from '../validate.js';

const kebab = (key) => key.replace(/([A-Z])/g, '-$1').toLowerCase();

// All custom properties for one variant, grouped by layer
function variantVars(variant, mode) {
  const hex = (key) => formatHex(variant.ui[key]);
  const pick = (path) => { const [group, key] = path.split('.'); return formatHex(variant[group][key]); };
  const mix = (color, alpha) => `color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent)`;
  const lift = elevation[mode];
  const tints = Object.fromEntries(Object.entries(tintedBackgrounds(variant)).map(([k, c]) => [k, formatHex(c)]));
  // Each role has its own validated tint
  const roleTint = (key) => ({ accent: tints.infoTint, pass: tints.passTint, fail: tints.failTint, warn: tints.warnTint })[key];

  return [
    ['Hues (primitive palette)', Object.entries(hues).map(([name, path]) => `--opo-${name}: ${pick(path)};`)],
    ['Surfaces, text and semantic base colors', Object.entries(variant.ui).map(([key, color]) => `--opo-${kebab(key)}: ${formatHex(color)};`)],
    ['Syntax', Object.entries(variant.syntax).map(([key, color]) => `--opo-syntax-${key}: ${formatHex(color)};`)],
    ['Roles: error, warning, success and info, each with a tint', [
      ...Object.entries(roles).flatMap(([name, key]) => [
        `--opo-${name}: ${hex(key)};`,
        `--opo-${name}-bg: ${roleTint(key)};`,
      ]),
      `--opo-neutral-bg: ${tints.neutralTint};`,
      // Badges and labels: role text on its own -bg tint (e.g. --opo-error
      // on --opo-error-bg), the same colors as messages. Text on a solid
      // accent, error, warning or success fill (buttons):
      `--opo-text-on-fill: ${hex('bg')};`,
    ]],
    ['Interface', [
      `--opo-border: ${hex('neutral')};`,
      // Decorative only: below 3:1, so not for boundaries that must be seen
      `--opo-border-muted: ${mix(hex('neutral'), 0.35)};`,
      // Focus ring, from the element outward: a gap in --opo-focus-inner, a
      // band in --opo-focus-band and an outline in --opo-focus (see README).
      // The outline reaches 3:1 against every surface and tint, the gap
      // against every solid fill (validate.js, design checks)
      `--opo-focus: ${hex('text')};`,
      `--opo-focus-inner: ${hex('bg')};`,
      `--opo-focus-band: ${focusBand[mode]};`,
      `--opo-link: ${hex('accent')};`,
      `--opo-code-bg: ${hex('bgPanel')};`,
      `--opo-shadow: ${mix('#000', lift.shadow)};`,
      `--opo-shadow-strong: ${mix('#000', lift.shadowStrong)};`,
      `--opo-backdrop: ${mix('#000', lift.backdrop)};`,
    ]],
    ['Selection: solid with bg-colored text, or a tint where text keeps its color', [
      `--opo-selection: ${hex('accent')};`,
      `--opo-selection-text: ${hex('bg')};`,
      `--opo-accent-selection: ${tints.textSelection};`,
      `--opo-accent-bg: ${tints.listSelection};`,
      `--opo-accent-border: ${hex('accent')};`,
    ]],
    ['Severity scale for issues and findings (pair each with a label or icon)',
      Object.entries(severity).flatMap(([name, key]) => [
        `--opo-severity-${name}: ${hex(key)};`,
        `--opo-severity-${name}-bg: ${roleTint(key)};`,
      ])],
    ['Earlier names, kept so existing code keeps working (prefer the roles above)', [
      `--opo-pass-bg: ${tints.passTint};`,
      `--opo-fail-bg: ${tints.failTint};`,
      `--opo-warn-bg: ${tints.warnTint};`,
      `--opo-border-light: ${mix(hex('neutral'), 0.35)};`,
    ]],
  ];
}

function rootBlock(variant, mode, indent) {
  const lines = [`${indent}:root {`];
  variantVars(variant, mode).forEach(([title, vars], i) => {
    if (i > 0) lines.push('');
    lines.push(`${indent}  /* ${title} */`);
    for (const line of vars) lines.push(`${indent}  ${line}`);
  });
  lines.push(`${indent}}`);
  return lines;
}

/**
 * All custom properties for one variant as { '--opo-bg': '#fbf8f2', ... },
 * for pages that switch variants at runtime (site, contrast grid).
 */
export function cssVariables(variant, mode) {
  return Object.fromEntries(variantVars(variant, mode).flatMap(([, vars]) =>
    vars.map(line => line.slice(0, -1).split(': '))));
}

function header(label) {
  return [
    `/* Opo ${label} — Colorblind-safe accessible theme */`,
    `/* https://github.com/IschaGast/opo-theme */`,
    '',
  ];
}

/**
 * Generate per-variant CSS file.
 */
export function generateCssVariant(variant, mode) {
  const label = mode === 'hc' ? 'High Contrast' : mode.charAt(0).toUpperCase() + mode.slice(1);
  return [...header(label), ...rootBlock(variant, mode, '')].join('\n') + '\n';
}

/**
 * Generate combined CSS with prefers-color-scheme.
 */
export function generateCssCombined(lightVariant, darkVariant) {
  return [
    ...header('Light and Dark'),
    ...rootBlock(lightVariant, 'light', ''),
    '',
    '@media (prefers-color-scheme: dark) {',
    ...rootBlock(darkVariant, 'dark', '  '),
    '}',
  ].join('\n') + '\n';
}
