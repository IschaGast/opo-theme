/**
 * APCA (Accessible Perceptual Contrast Algorithm), version 0.0.98G-4g, the
 * contrast method proposed for WCAG 3. Returns |Lc|, 0 to about 106.
 * Implemented from the published constants (github.com/Myndex/apca-w3), so
 * no dependency is needed. Text polarity matters: apca(text, background).
 */

import { formatHex, parse } from 'culori';

const lin = (x) => Math.pow(Math.max(0, Math.min(1, x)), 2.4);

// Screen luminance with APCA's soft clamp for near-black colors
function luminance(color) {
  const c = parse(formatHex(color));
  const y = 0.2126729 * lin(c.r) + 0.7151522 * lin(c.g) + 0.072175 * lin(c.b);
  return y < 0.022 ? y + Math.pow(0.022 - y, 1.414) : y;
}

export function apca(text, background) {
  const yt = luminance(text), yb = luminance(background);
  if (Math.abs(yb - yt) < 0.0005) return 0;
  let out;
  if (yb > yt) {   // dark text on a light background
    const s = (Math.pow(yb, 0.56) - Math.pow(yt, 0.57)) * 1.14;
    out = s < 0.1 ? 0 : s - 0.027;
  } else {         // light text on a dark background
    const s = (Math.pow(yb, 0.65) - Math.pow(yt, 0.62)) * 1.14;
    out = s > -0.1 ? 0 : s + 0.027;
  }
  return Math.abs(out * 100);
}

// APCA levels used by Opo (Lc), after the APCA readability criterion:
// 90 preferred for body text, 75 minimum for body text and code, 60 for
// other readable text (labels, secondary text), 45 for large text and
// non-text elements that must be seen.
export const LC = { bodyPreferred: 90, body: 75, secondary: 60, nonText: 45 };
