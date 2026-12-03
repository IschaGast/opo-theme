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

import { formatHex } from 'culori';

// The 4-color theme string and the legacy 8-color string for a variant
export function slackStrings(variant, mode) {
  const columnBg     = formatHex(variant.ui.bg);
  const menuBgHover  = formatHex(variant.ui.bgHover);
  const activeItem   = formatHex(variant.ui.accent);
  const activeText   = mode === 'dark' ? formatHex(variant.ui.bg) : '#ffffff';
  const hoverItem    = formatHex(variant.ui.bgPanel);
  const textColor    = formatHex(variant.ui.textMid);
  const presence     = formatHex(variant.ui.pass);
  // Slack draws white text on the mention badge. The dark variant's error
  // color is too light for that, so darken it to L=0.54: white text above
  // 4.5:1 and above 3:1 against the dark column (APCA cannot also reach
  // Lc 45 there; the audit lists it as a known limit)
  const mentionBadge = mode === 'dark'
    ? formatHex({ ...variant.ui.fail, l: 0.54 })
    : formatHex(variant.ui.fail);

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
