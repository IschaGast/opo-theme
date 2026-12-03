# Opo

Accessible, colorblind-safe, OKLCH-based color theme for editors, terminals, and web. Every text color meets WCAG 2 and APCA, the contrast method proposed for WCAG 3.

Named after the Sranantongo word **opo** (to rise, to open), from the Surinamese national anthem.

## Variants

- **Opo Light** — warm off-white background
- **Opo Dark** — dark warm background
- **Opo High Contrast** — WCAG AAA (7:1) and APCA Lc 90 for body text

Each variant is defined in full; none is derived from another, so each can meet the same targets.

## Color Philosophy

- All colors defined in [OKLCH](https://oklch.com/), found by a search against a written accessibility spec ([research/](research/README.md))
- **APCA Lc 75** for body text, code and the four semantic colors on every background and tint (Lc 90 for body text in High Contrast), **Lc 60** for secondary text, plus WCAG AA (AAA in High Contrast)
- Four semantic colors: **error** red, **warning** amber, **success** green, **info** blue, each with its own message tint; all pairs stay apart under simulated deuteranopia, protanopia and tritanopia, with a margin above the minimum
- Message tints (info, success, warning, error) differ clearly from each other, also with color vision deficiency
- Selections are solid accent with background-colored text wherever a tool allows it
- Bold keywords and italic comments, so code does not rely on color alone (WCAG 1.4.1)
- 858 checks enforced at build time (286 per variant): contrast, color vision distance, design checks and terminal colors; `npm run audit` checks the 3705 color pairs in the generated files

### Palette (Light)

| Role | Hex | WCAG vs bg | APCA vs bg |
|------|-----|------------|------------|
| Background | `#fffbf3` | | |
| Text | `#191715` | 17.32:1 | Lc 102.4 |
| Text mid | `#5d5043` | 7.55:1 | Lc 84.8 |
| Text faint | `#6c655d` | 5.56:1 | Lc 76.5 |
| Accent / info | `#00507f` | 8.29:1 | Lc 86.6 |
| Success | `#003831` | 12.64:1 | Lc 96.7 |
| Error | `#770800` | 11.18:1 | Lc 92.4 |
| Warning | `#534400` | 9.27:1 | Lc 89.8 |

In the code, `accent`, `pass`, `fail` and `warn` are the info, success, error and warning colors.

### Syntax (Light)

| Token | Hex | Style | Color |
|-------|-----|-------|-------|
| Keyword | `#191715` | bold | Text |
| Type | `#534400` | | Amber (warning) |
| Comment | `#615c57` | italic | Gray |
| Function | `#00507f` | | Blue (info) |
| String | `#003831` | | Green (success) |

### VS Code

Copy `dist/vscode/` to your extensions directory, or install the `.vsix`:

```bash
cd dist/vscode && npx @vscode/vsce package && code --install-extension opo-theme-1.0.0.vsix
```

### Ghostty

Copy a theme file to `~/.config/ghostty/themes/`:

```bash
cp dist/ghostty/opo-light ~/.config/ghostty/themes/
```

Add to your Ghostty config:

```
theme = opo-light
```

### Alacritty

Copy a theme file and import it in your `alacritty.toml` (since Alacritty 0.14, `import` belongs under `[general]`):

```bash
mkdir -p ~/.config/alacritty/themes && cp dist/alacritty/opo-light.toml ~/.config/alacritty/themes/
```

```toml
[general]
import = ["~/.config/alacritty/themes/opo-light.toml"]
```

### iTerm2

Double-click a `.itermcolors` file from `dist/iterm/`, or import via Preferences > Profiles > Colors > Color Presets.

### Windows Terminal

Copy the contents of `dist/windows-terminal/opo-themes.json` into the `schemes` array in your `settings.json`. Then set `colorScheme` to `"Opo Light"`, `"Opo Dark"`, or `"Opo High Contrast"`.

### Zed

Copy `dist/zed/opo.json` to `~/.config/zed/themes/`:

```bash
cp dist/zed/opo.json ~/.config/zed/themes/
```

### JetBrains (IntelliJ, WebStorm, etc.)

Import a `.icls` file from `dist/jetbrains/` via Settings > Editor > Color Scheme > Import Scheme.

### Neovim

Copy `dist/neovim/opo.nvim/` to your Neovim runtime path, or use a plugin manager:

```lua
-- lazy.nvim
{ dir = "/path/to/opo-theme/dist/neovim/opo.nvim" }
```

```lua
-- Usage
vim.cmd("colorscheme opo")

-- Or with explicit variant
require("opo").setup({ style = "dark" })
```

### Warp

Copy a theme file to `~/.warp/themes/`:

```bash
cp dist/warp/opo-light.yaml ~/.warp/themes/
```

### Slack

Open a theme file from `dist/slack/` and copy the 4-color string (System navigation, Selected items, Presence indication, Notifications). In Slack, go to Preferences > Appearance > Custom theme > Import and paste it. For Opo Light and High Contrast, turn "Darker sidebars" off. Each file also has the legacy 8-color string, for "Paste your legacy theme colors".

### Bear

Bear 2 only lists the themes it ships with, so an Opo theme replaces one of them. Back up a bundled theme you don't use, then copy an Opo file over it under that name:

```bash
cd /Applications/Bear.app/Contents/Frameworks/BearCore.framework/Versions/A/Resources/
cp "Solarized Light.theme" ~/Desktop/
cp "/path/to/opo-theme/dist/bear/Opo Light.theme" "Solarized Light.theme"
```

Restart Bear and pick that theme name. A Bear update restores the original file, so repeat this after updating.

### Typora

Copy the CSS files to Typora's theme folder (Preferences > Appearance > Open Theme Folder):

```bash
cp dist/typora/opo-*.css ~/Library/Application\ Support/abnerworks.Typora/themes/
```

Restart Typora and choose Opo Light, Opo Dark or Opo Hc from the Themes menu.

### iA Presenter

In iA Presenter, open Settings > Themes and create a new theme. Open the folder the app creates for it, replace its `template.json` and `presets.json` with the files from `dist/ia-presenter/`, and keep the `.css` file the app made. The theme has light and dark presets.

### cmux

cmux reads its terminal colors from the Ghostty config, so it uses the Ghostty theme files. Copy them as described under [Ghostty](#ghostty), then set a theme per appearance in `~/.config/ghostty/config`:

```
theme = dark:opo-dark,light:opo-light
```

### Raycast

Custom themes need Raycast Pro. Open the import link for a variant, which adds the theme to Raycast:

```bash
open "$(cat dist/raycast/opo-light.txt)"
open "$(cat dist/raycast/opo-dark.txt)"
```

Then pick Opo Light and Opo Dark under Settings > General > Appearance. `dist/raycast/` also has each theme as JSON (ray.so format).

### Firefox

`dist/firefox/opo/` is one theme add-on that follows the Firefox light/dark setting; `dist/firefox/opo-hc/` is High Contrast. To try one, open `about:debugging`, choose This Firefox > Load Temporary Add-on and select its `manifest.json`. A temporary add-on is removed when Firefox restarts; a permanent install needs an add-on signed by addons.mozilla.org.

### macOS color picker

Copy a `.clr` file from `dist/macos/` into `~/Library/Colors/`. The palette then shows up under Color Palettes in the color picker of every Mac app (Keynote, Pages, Notes, etc.). Each palette holds the backgrounds, the text colors and the six named hues, named as the `--opo-` custom properties.

### Adobe (Illustrator, Photoshop, InDesign)

`dist/adobe/` has one `.ase` file per variant with the same swatches as the macOS palettes. Open it from the Swatches panel menu: Import Swatches in Photoshop, Open Swatch Library > Other Library in Illustrator, Load Swatches in InDesign.

### Figma

`dist/figma/` has the same swatches as design tokens in the DTCG format, one `.tokens.json` file per variant. Import them as variables into one collection, so each file becomes a mode. Plugins that read DTCG tokens, such as Tokens Studio, accept the same files.

### CSS

Include a CSS file in your web project:

```html
<link rel="stylesheet" href="opo-light.css">
```

Or use `opo.css` for automatic light/dark switching via `prefers-color-scheme`.

All custom properties are prefixed with `--opo-`, in two layers as in most current themes (Catppuccin, GitHub Primer): named hues, and roles built on them. Use the roles in UI code, so the meaning stays the same when the variant changes:

```css
body {
  background: var(--opo-bg);
  color: var(--opo-text);
}
a { color: var(--opo-link); }
.error, .badge.error { color: var(--opo-error); background: var(--opo-error-bg); }
:focus-visible {
  outline: 3px solid var(--opo-focus);
  outline-offset: 6px;
  box-shadow: 0 0 0 3px var(--opo-focus-inner), 0 0 0 6px var(--opo-focus-band);
}
/* Links in running text: thinner band and outline, with air inside the ring,
   so it does not cover the lines or words next to it */
p a:focus-visible {
  padding: 5px 2px;
  margin-inline: -2px;
  outline-width: 2px;
  outline-offset: 2px;
  box-shadow: 0 0 0 2px var(--opo-focus-band);
}
```

| Layer | Variables |
|-------|-----------|
| Hues | `--opo-blue`, `-green`, `-amber`, `-red` |
| Surfaces and text | `--opo-bg`, `-bg-panel`, `-bg-hover`, `--opo-text`, `-text-mid`, `-text-faint`, `--opo-accent` |
| Roles | `--opo-error`, `-warning`, `-success`, `-info`, `-neutral`, each with a `-bg` tint; `--opo-text-on-fill` for text on a solid role or accent fill |
| Interface | `--opo-border` (3:1 or more), `-border-muted` (decorative), `-focus`, `-focus-inner` and `-focus-band` (focus ring), `-link`, `-code-bg`, `-shadow`, `-shadow-strong`, `-backdrop` |
| Selection | `--opo-selection` with `-selection-text` (solid), or `--opo-accent-selection` where text keeps its color |
| Syntax | `--opo-syntax-keyword`, `-type`, `-comment`, `-function`, `-string` |
| Severity | `--opo-severity-critical`, `-major`, `-minor`, each with a `-bg` tint |

Every text, role, hue and syntax color is validated on every surface and tint, so any foreground may be used on any background. The `-bg` tints are solid colors (the exact composites that are checked), so they also hold their contrast on a panel or hover surface; `npm run audit` reads the generated CSS back and checks every pair. Badges and labels use the same colors as messages: role text on its own `-bg` tint. `--opo-text-on-fill` is for solid accent and role fills such as buttons. The focus ring, as in the example, is from the element outward a gap in `--opo-focus-inner` (background), a band in `--opo-focus-band` (light blue, mid blue in dark) and an outline in `--opo-focus` (body text color). The outline reaches 3:1 and APCA Lc 45 against every surface and tint, and the gap against every solid fill, so the ring is visible wherever it sits (WCAG 2.4.13). Corners follow the element: outline and box-shadow take its border-radius plus their distance, so they stay parallel. The outline stays in forced-colors mode, where box-shadow is dropped. `--opo-border-muted` is decorative. Roles, and their `-bg` tints, stay apart under color vision deficiency (CIEDE2000 of at least 11 for the roles and 5 for the calm `-bg` tints); still give every message and chart category a label, so meaning never depends on color alone. Pair severities with a label or icon too. A resolved finding is a status, not a severity: use `--opo-success`. The earlier names `--opo-pass`, `-fail`, `-warn`, their `-bg` tints and `--opo-border-light` still work.

### Use in another project

Install the package from GitHub. With a `semver:` range, `npm update opo-theme` picks up every new 2.x release tag:

```bash
npm install "github:IschaGast/opo-theme#semver:^2.0.0"
```

Version 2 is a new palette. The roles (`--opo-error`, `-warning`, `-success`, `-info` and their tints) keep their names; error is now red and success green. The hues `--opo-navy`, `-orange`, `-teal` and `-plum` are gone: use the roles, or `--opo-blue`, `-green`, `-amber`, `-red`.

Import a CSS file (with a bundler such as Vite):

```css
@import "opo-theme/dist/css/opo-light.css";
```

For places that cannot read CSS custom properties, such as a web app manifest or a `theme-color` meta tag, `dist/json/opo.json` has every color per variant as hex (`hues`, `ui`, `roles`, `syntax`, `severity` and the 16 `ansi` colors).

A new release is a version bump in `package.json` plus a matching tag (`v1.3.0`), pushed to GitHub.

### Slidev

`dist/slidev/` is a local [Slidev](https://sli.dev) theme: Slidev's default theme with Opo colors (light and dark), Atkinson Hyperlegible Next, and an iA Presenter-style layer on top. Every layout is top left, so text does not jump between slides; only `layout: center` centers vertically. Heading sizes, weights and line heights follow iA Presenter, with balanced line wrapping. Code blocks use the VS Code theme for highlighting.

The default theme's layouts and styles are vendored unchanged in `src/slidev-default/` (MIT), because a theme outside the project cannot import `@slidev/theme-default`.

Point to it from the frontmatter of your `slides.md`:

```yaml
---
theme: ../opo-theme/dist/slidev
---
```

`dist/slidev/example.md` has one slide per built-in layout. Run it from a Slidev project:

```bash
npx slidev ../opo-theme/dist/slidev/example.md
```

## Recommended Font

Opo pairs best with **[Atkinson Hyperlegible Mono](https://www.brailleinstitute.org/freefont/)** — designed by the Braille Institute for maximum character legibility, with exaggerated letter differentiation (distinct I/l/1, O/0) for low vision and dyslexia.

For terminals and CLI tools (Claude Code, starship, etc.) that use Unicode symbols, install the **Nerd Font** variant which adds 3000+ icons:

```bash
brew install --cask font-atkynson-mono-nerd-font
```

### VS Code settings

Add to your `settings.json` for the full Opo experience:

```json
{
  "editor.fontFamily": "AtkynsonMono Nerd Font Mono, monospace",
  "editor.fontSize": 15,
  "terminal.integrated.fontFamily": "AtkynsonMono Nerd Font Mono",
  "editor.fontLigatures": false,
  "editor.bracketPairColorization.enabled": false
}
```

### Ghostty

Set your terminal font in `~/.config/ghostty/config`:

```
font-family = AtkynsonMono Nerd Font Mono
```

### Slack

Set **Atkinson Hyperlegible Next** via Preferences > Themes > Font.

## Building from Source

```bash
npm install
npm run build
```

The build script:
1. Loads the three variants from `src/palette.js` and the terminal colors from `src/ansi.js`
2. Validates every variant (fails if any check is below target): WCAG 2 and APCA contrast for every text color on every background and tint, color vision distance for color pairs and message tints, design checks (tints visible, text hierarchy visible), and the 16 terminal colors
3. Generates every theme file in `dist/`
4. Writes the project site to `dist/site/` with a contrast grid at `dist/site/contrast/`: every pair from step 2 drawn in its real colors, per variant, with a color vision deficiency preview. It uses the same data as the build check, so it shows exactly what is enforced

`npm run audit` then checks the generated files themselves: the foreground/background pairs each tool actually uses (WCAG and APCA), tints composited the way the tool draws them, and accessibility-relevant keys that would otherwise fall back to a tool default. Pairs where a tool fixes one side, so APCA cannot be met together with WCAG, are listed as known limits.

### Changing colors

The palette values are written by `research/export.mjs` from the search results in `research/results/`. To change a requirement or a color, follow [research/README.md](research/README.md): edit the spec, rerun the search from the current results, export, build and audit.

## Design Rationale

See [docs/design-rationale.md](docs/design-rationale.md) for the reasoning behind every design decision, and [research/README.md](research/README.md) for the spec, the search and its results.

## License

MIT
