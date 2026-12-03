# Design Rationale

The reasoning behind every design decision in Opo 2. The spec, the search and its results are in [research/README.md](../research/README.md).

## Goal: Accessible for as Many People as Possible

Opo 2 starts from requirements, not from colors. Every text color must be readable for people with low vision, every color that carries meaning must stay apart for people with any type of color vision deficiency (CVD), and the theme must pass both WCAG 2 and APCA, the contrast method proposed for WCAG 3. The colors were then found by a search that accepts a palette only when every requirement holds (see research/).

Version 1 derived dark and high contrast from the light palette and met WCAG 2. Under APCA its secondary text in dark reached about Lc 50, and its semantic colors only just stayed apart under CVD. Version 2 defines each variant in full and meets both standards with a margin.

## Contrast: WCAG 2 and APCA, by Tier

| Tier | Colors | Light, dark | High contrast |
|---|---|---|---|
| Body | text, keywords, code, error, warning, success, info | APCA Lc 75, WCAG 4.5:1 | APCA Lc 75 (body text Lc 90), WCAG 7:1 |
| Secondary | textMid, textFaint, comments, borders as text | APCA Lc 60, WCAG 4.5:1 | APCA Lc 75, WCAG 7:1 |
| Fills | bg-colored text on badges (Lc 60) and on the selection (Lc 75) | WCAG 4.5:1 | WCAG 7:1 |
| Non-text | fills, borders and focus ring vs background | 3:1 (WCAG 1.4.11), Lc 45 | 3:1, Lc 45 |

**Why these levels:** APCA's readability guidance gives Lc 75 as the minimum for body text and Lc 90 as preferred, Lc 60 for other readable text, and Lc 45 for large text and non-text elements. Code is read like body text, so it gets the body level. APCA weighs polarity and lightness differently from WCAG 2: on a light background it asks for darker colors than WCAG does, on a dark background for lighter ones. Meeting both means satisfying the stricter of the two for every pair.

Every pair is checked on all 10 surfaces: `bg`, `bgPanel`, `bgHover`, and the 7 tints tools draw text on (info, success, warning and error messages, text selection, list selection, neutral). APCA is implemented in `src/apca.js` from the published APCA-W3 constants.

## Color Vision Deficiency

Color pairs are compared by CIEDE2000 under normal vision and simulated deuteranopia, protanopia and tritanopia (Brettel, Viénot and Mollon at full severity, via culori); the smallest distance counts. Each minimum is raised by a margin of 2, for partial CVD, other displays and rounding.

| Pair | Minimum |
|---|---|
| Error, warning, success and info, every pair | 9 + 2 |
| Keyword (body text, bold) and comment (italic) vs type, function and string | 4.5 + 2 |
| Info, success, warning and error message tints, every pair | 3 + 2 (and 8 under normal vision); tints stay calm, chroma 0.06 or less |
| The six chromatic terminal colors of each set | 5 + 2 |

**Why four semantic colors:** under protanopia and deuteranopia mostly a blue-yellow axis and lightness remain. At the lightness APCA requires, four colors fit with this margin; a fifth (a purple for keywords or types) could not stay both colored and apart from blue in dark. Keywords are therefore bold body text, which also keeps code calm.

**Why red and green are back:** version 1 used blue and orange (after Okabe and Ito) because red and green collide for most CVD types. That holds for a typical bright red and green. Here the green is cool and the red warm, so they stay apart on the blue-yellow axis that protanopia and deuteranopia keep, and the build checks the actual distance under each simulation (at least 11). Red and green match what people expect for error and success, and every message also has a label.

## Message Tints

Each semantic color has its own tint (`--opo-error-bg` and so on), chosen independently of the text color: a light, clearly colored mint, yellow, blue and rose on light, and deep versions on dark. Version 1 mixed a small amount of each dark text color into the background, which made all message tints look alike. The tints must differ from each other by at least CIEDE2000 8 under normal vision and 7 under CVD, and be visible against the background.

Tints are solid colors. Tools that draw highlights translucently over the editor (VS Code, Zed) get an overlay color with alpha that composites to exactly the checked tint (`src/variants.js`).

## Text Hierarchy

Body text, textMid and textFaint must each differ visibly from the next step (CIEDE2000 6 and 4), and comments must be visibly quieter than body text (8). This keeps a hierarchy even though secondary text must reach Lc 60, which leaves little room on a light background.

## Backgrounds: Warm Paper

Light uses a warm off-white (OKLCH L 0.985, hue 82°), dark a very dark warm brown (L 0.18), and high contrast a near-white (L 0.997) for the largest contrast.

**Why:**

- **Dark text on a light background** reads better than the reverse ([Buchner & Baumgartner, 2007](https://doi.org/10.1080/00140130701306413)); this supports light as the main variant, not the warm tint itself
- **British Dyslexia Association** recommends "dark text on a light (not white) background" ([BDA Style Guide](https://www.bdadyslexia.org.uk/advice/employers/creating-a-dyslexia-friendly-workplace/dyslexia-friendly-style-guide))
- **Precedent**: Solarized, Kindle and Apple Books use warm off-white in the L 96-98% range
- Warmth itself is a design judgment, not a measured effect. A yellower cream was tried and rejected: it reads as aged paper

## Color Space: OKLCH

All colors are defined in [OKLCH](https://oklch.com/). Equal steps in lightness look like equal steps in brightness, unlike HSL ([Ottosson, 2020](https://bottosson.github.io/posts/oklab/)), which makes a search over lightness, chroma and hue meaningful. Every color is evaluated as the 8-bit hex that ships, and stored with enough precision to convert back to that exact hex.

## What the Limits Look Like

- On a light background, Lc 75 needs dark colors (OKLCH L of about 0.41 or less). sRGB has little chroma for blue and amber at that lightness, so the light info color is a deep blue and the warning color an olive amber. A rule keeps the info color at least CIEDE2000 25 from body text, so blue headings and links still read as blue. The tints and badges carry the brighter identity.
- On a dark background, Lc 75 needs L of about 0.83 or more, so dark semantic colors are light pastels.
- High contrast needs Lc 90 for body text, which makes body text black.

## Syntax Highlighting

| Token | Color | Style |
|---|---|---|
| Keyword | Body text | bold |
| Type | Warning (amber) | |
| Comment | Comment gray | italic |
| Function | Info (blue) | |
| String | Success (green) | |

Bold and italic are a second, non-color signal (WCAG 1.4.1): bold for keywords gives language constructs weight, italic for comments signals "not code". Underlining functions was rejected: functions are frequent and underlines collide with descenders and look like links.

## Terminal Colors

Red, green, yellow and blue are the error, success, warning and info colors (in dark and high contrast the terminal green is chosen separately, so cyan fits between green and blue). Magenta, cyan and the bright set were searched with the same rules: each is body text in a terminal, so APCA Lc 75 and the WCAG target on the background and on the selection tint, and the six chromatic colors of each set apart under CVD.

On light and high contrast, bright colors are darker (bolder): lighter colors would lose contrast on a light background. On dark, bright colors are lighter. White and bright white on light, and black on dark, are surfaces by convention (reverse video, status bars) and are checked with the opposite text colors drawn on them.

## Validation

- **Build** (`npm run build`, `src/validate.js`): 286 checks per variant, 858 in total: 140 contrast pairs (WCAG and APCA), 18 CVD pairs, 66 design checks (including the focus ring) and 62 terminal checks. The build writes no files if any check fails.
- **Audit** (`npm run audit`): reads the generated files back and checks the 3705 color pairs each tool actually draws, with WCAG and APCA, including tints composited the way the tool draws them. Where a tool fixes one side of a pair (Slack's white badge text, iA Presenter's single accent value for light and dark slides) APCA cannot be met together with WCAG; WCAG still passes there, and the audit lists these as known limits.

## Recommended Fonts

Opo defines colors only — font choice is left to the application. These fonts pair well with the theme's accessibility goals:

### Code (Monospace)

- **[Atkinson Hyperlegible Mono](https://www.brailleinstitute.org/freefont/)** — designed by the Braille Institute for maximum character legibility, exaggerated letter differentiation (I/l/1, O/0), ideal for accessibility-first setups. Use the [Nerd Font variant](https://github.com/ryanoasis/nerd-fonts) (`font-atkynson-mono-nerd-font`) for terminal tools that rely on Unicode symbols.
- **[JetBrains Mono](https://www.jetbrains.com/lp/mono/)** — increased x-height and letter spacing for readability, programming ligatures, open source
- **[Monaspace](https://monaspace.githubnext.com/)** — texture healing for more even typographic color, multiple widths
- **[Fira Code](https://github.com/tonsky/FiraCode)** — wide language support, programming ligatures

### UI and Reading (Proportional)

- **[Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/)** — designed by the Braille Institute specifically for maximum character legibility, with exaggerated letter differentiation (e.g., distinct I/l/1, O/0) for low vision and dyslexia

## References

- Somers, A. (Myndex). [APCA: Accessible Perceptual Contrast Algorithm](https://github.com/Myndex/apca-w3), and its [readability criterion](https://readtech.org/ARC/).
- Brettel, H., Viénot, F. & Mollon, J. (1997). Computerized simulation of color appearance for dichromats. JOSA A 14(10).
- Okabe, M. & Ito, K. (2008). [Color Universal Design (CUD)](https://jfly.uni-koeln.de/color/). University of Tokyo.
- Wong, B. (2011). [Color blindness](https://doi.org/10.1038/nmeth.1618). Nature Methods 8(6), 441.
- Ottosson, B. (2020). [A perceptual color space for image processing](https://bottosson.github.io/posts/oklab/). OKLCH/Oklab.
- Buchner, A. & Baumgartner, N. (2007). [Text-background polarity affects performance irrespective of ambient illumination and color contrast](https://doi.org/10.1080/00140130701306413). Ergonomics, 50(7).
- Stripe. [Designing Accessible Color Systems](https://stripe.com/blog/accessible-color-systems). (CIELAB approach to accessible palette design.)
- Schoonover, E. [Solarized](https://ethanschoonover.com/solarized/). (CIELAB-based theme with warm backgrounds.)
- British Dyslexia Association. [Dyslexia Friendly Style Guide](https://www.bdadyslexia.org.uk/advice/employers/creating-a-dyslexia-friendly-workplace/dyslexia-friendly-style-guide).
- W3C. [WCAG 2.1 — 1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html).
- W3C. [WCAG 2.1 — 1.4.1 Use of Color](https://www.w3.org/WAI/WCAG21/Understanding/use-of-color.html).
- W3C. [WCAG 2.1 — 1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast.html).
