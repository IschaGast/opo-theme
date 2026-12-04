/**
 * Opo Theme — Slack Theme Generator
 *
 * Slack custom themes are 4 hex colors:
 *   System navigation, Selected items, Presence indication, Notifications
 * Slack adapts the colors it derives from them to keep contrast. Import
 * with Preferences > Appearance > Custom theme > Import.
 *
 * The legacy format, still accepted under "Paste your legacy theme colors",
 * is 8 colors:
 *   Column BG, Menu BG Hover, Active Item, Active Item Text,
 *   Hover Item, Text Color, Active Presence, Mention Badge
 * A legacy string maps to the new fields by positions 1, 3, 7 and 8, so the
 * 4-color string uses those same values.
 */

import { clampChroma, formatHex, wcagContrast } from 'culori';
import { apca, LC } from '../apca.js';

// Slack draws its colors as fills, dots and badges, not as text on the
// sidebar, so the text-level role colors (Lc 75, deep in light) look gray
// there. Each fill gets the most saturated color of its role's hue that
// still meets what it is used for.
function vivid(role, ok) {
  let best = null;
  for (let l = 0.25; l <= 0.95; l += 0.005) {
    const c = formatHex(clampChroma({ mode: 'oklch', l, c: 0.4, h: role.h }, 'oklch'));
    const chroma = clampChroma({ mode: 'oklch', l, c: 0.4, h: role.h }, 'oklch').c;
    if (ok(c) && (!best || chroma > best.chroma)) best = { hex: c, chroma };
  }
  return best ? best.hex : formatHex(role);
}

// The 4-color theme string and the legacy 8-color string for a variant
export function slackStrings(variant, mode) {
  const columnBg     = formatHex(variant.ui.bg);
  const menuBgHover  = formatHex(variant.ui.bgHover);
  const hoverItem    = formatHex(variant.ui.bgPanel);
  const textColor    = formatHex(variant.ui.textMid);
  const textTarget   = mode === 'hc' ? 7 : 4.5;
  const whiteText    = (c) => wcagContrast('#ffffff', c) >= textTarget && apca('#ffffff', c) >= LC.body;
  const onColumn     = (c) => wcagContrast(c, columnBg) >= 3 && apca(c, columnBg) >= LC.nonText;
  // Selected items carry the selected channel's name: white in light and
  // high contrast, the background color in dark (on the light accent)
  const activeText   = mode === 'dark' ? columnBg : '#ffffff';
  const activeItem   = mode === 'dark' ? formatHex(variant.ui.accent) : vivid(variant.ui.accent, (c) => whiteText(c) && onColumn(c));
  // The presence dot only has to be seen against the sidebar; dark success
  // is already bright, and more chroma there would be neon
  const presence     = mode === 'dark' ? formatHex(variant.ui.pass) : vivid(variant.ui.pass, onColumn);
  // Slack draws white text on the mention badge. In dark that keeps the
  // badge too dark for Lc 45 against the dark sidebar (3:1 still holds);
  // the audit lists it as a known limit. Dark error leans to salmon (hue
  // 45), which turns orange at badge lightness, so the badge uses red's hue
  const red          = { ...variant.ui.fail, h: Math.min(variant.ui.fail.h, 31) };
  const mentionBadge = vivid(red, (c) => whiteText(c) && wcagContrast(c, columnBg) >= 3);

  const theme = [columnBg, activeItem, presence, mentionBadge].join(', ');
  const legacy = [
    columnBg, menuBgHover, activeItem, activeText,
    hoverItem, textColor, presence, mentionBadge,
  ].join(',');
  return { theme, legacy };
}

export function generateSlack(variant, mode) {
  const { theme, legacy } = slackStrings(variant, mode);
  const label = mode === 'hc' ? 'High Contrast' : mode.charAt(0).toUpperCase() + mode.slice(1);

  return [
    `Opo ${label} — Slack Theme`,
    `https://github.com/IschaGast/opo-theme`,
    '',
    `Slack > Preferences > Appearance > Custom theme > Import, then paste:`,
    `(System navigation, Selected items, Presence indication, Notifications)`,
    '',
    theme,
    '',
    mode === 'dark' ? `Keep "Darker sidebars" on.` : `Turn "Darker sidebars" off: with a light navigation color it makes channel names unreadable.`,
    '',
    `Legacy theme string (8 colors, for "Paste your legacy theme colors"):`,
    '',
    legacy,
    '',
  ].join('\n');
}
