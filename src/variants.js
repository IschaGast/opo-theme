/**
 * Opo Theme — Variants
 *
 * Each variant is defined in full in palette.js (no derivation). This file
 * assembles a variant for the generators and adds, per tint, a translucent
 * overlay color for tools that draw highlights over the editor background
 * (VS Code, Zed): drawn over its base, the overlay composites to exactly the
 * solid tint that validate.js checks.
 */

import { formatHex, parse } from 'culori';
import { palettes } from './palette.js';
import { ansi } from './ansi.js';

const MODES = ['light', 'dark', 'hc'];
const check = (mode) => {
  if (!MODES.includes(mode)) throw new Error(`Unknown variant mode: "${mode}". Use "light", "dark", or "hc".`);
};

// The surface each tint is drawn on: list selection sits on side bars and
// panels, every other tint on the editor background
export const TINT_BASE = { listSelection: 'bgPanel' };

const rgb8 = (color) => { const c = parse(formatHex(color)); return [c.r, c.g, c.b].map(x => Math.round(x * 255)); };

/**
 * The translucent color that, drawn over base, composites to target: the
 * lowest alpha (in 1/255 steps) for which the color stays within sRGB, so
 * the tool keeps showing what is underneath where it can. Returns the
 * color, its alpha and #rrggbbaa.
 */
export function overlay(base, target) {
  const b = rgb8(base), t = rgb8(target);
  for (let a8 = 1; a8 <= 255; a8++) {
    const a = a8 / 255;
    const x = b.map((bc, i) => Math.round(bc + (t[i] - bc) / a));
    if (x.every(v => v >= 0 && v <= 255)) {
      // Check the composite rounds back to the target in every channel
      if (x.every((v, i) => Math.abs(Math.round(b[i] + (v - b[i]) * a) - t[i]) <= 1)) {
        const hex = '#' + x.map(v => v.toString(16).padStart(2, '0')).join('');
        return { color: hex, alpha: a, hex8: hex + a8.toString(16).padStart(2, '0') };
      }
    }
  }
  return { color: formatHex(target), alpha: 1, hex8: formatHex(target) + 'ff' };
}

/**
 * A variant: { ui, syntax, tints, overlays }. overlays[name] is the
 * translucent form of tints[name] over its base (see TINT_BASE).
 */
export function deriveVariant(mode) {
  check(mode);
  const { ui, syntax, tints } = palettes[mode];
  const overlays = Object.fromEntries(Object.entries(tints).map(([name, tint]) =>
    [name, overlay(ui[TINT_BASE[name] ?? 'bg'], tint)]));
  return { ui: { ...ui }, syntax: { ...syntax }, tints: { ...tints }, overlays };
}

/**
 * A translucent tint as #rrggbbaa, at a fraction of its full strength for
 * secondary highlights (half: halfway between the background and the tint).
 */
export function tintHex(variant, name, strength = 1) {
  const o = variant.overlays[name];
  const a8 = Math.max(1, Math.round(o.alpha * strength * 255));
  return o.color + a8.toString(16).padStart(2, '0');
}

/**
 * The 16 ANSI colors of a variant: { normal: [8], bright: [8] }.
 */
export function deriveAnsi(mode) {
  check(mode);
  return { normal: [...ansi[mode].normal], bright: [...ansi[mode].bright] };
}
