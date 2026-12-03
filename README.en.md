<div align="center">

# 💎 LM Glass

### A glassmorphism skin plugin for DeepSeek Harness

**A complete glass UI for DeepSeek Harness**<br>
One glass layer · 3 themes × 10 palettes · liquid-wave wallpaper · two floating panes · fully tunable

[![GitHub](https://img.shields.io/badge/GitHub-playzzz01%2FLM--Glass-181717?logo=github)](https://github.com/playzzz01/LM-Glass)
[![Version](https://img.shields.io/badge/version-1.9.0-blue)](https://github.com/playzzz01/LM-Glass/releases)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![DSH plugin](https://img.shields.io/badge/dsh-plugin-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) · **English**

[Quick start](#install) · [Screenshots](#screenshots) · [Themes](#themes) · [Settings](#settings-reference) · [How it works](#how-it-works)

</div>

No host code changes: open the panel from the **LM Glass** button at the bottom of the sidebar,
everything applies instantly and is remembered — turn the skin off and the stock UI is back with
zero residue.

- **One glass layer** — the whole app shares a single glass surface instead of each container
  painting its own (stacked layers made the conversation area progressively darker)
- **Themes × palettes are orthogonal** — themes change texture, palettes change hue, 30 looks
- **Performance first** — no full-screen filters, animations touch `transform` only, blur defaults to 0

---

## Interface

Open the settings panel from the sidebar button:

<div align="center">
  <img src="docs/ui-panel.jpg" width="720">
</div>

## Screenshots

The same glass, only the hue changes — surface colour, both wallpaper stops and the accent
colours move together, so no palette leaves a stray blue behind.

| | | |
|---|---|---|
| <img src="docs/palette-violet.jpg" width="240"> | <img src="docs/palette-magenta.jpg" width="240"> | <img src="docs/palette-wine.jpg" width="240"> |
| **Violet** | **Sakura** | **Wine** |
| <img src="docs/palette-deepblue.jpg" width="240"> | <img src="docs/palette-amber.jpg" width="240"> | <img src="docs/palette-emerald.jpg" width="240"> |
| **Deep Space** | **Amber** | **Emerald** |

Ten palettes in total: Graphite · Deep Space · Violet · Emerald · Wine · Amber · Celadon ·
Sakura · Olive · Indigo.

## Themes

| Theme | What it is |
|---|---|
| **Obsidian** | Default. Semi-translucent dark frost — calm for long sessions |
| **Clear** | Very low opacity; the wallpaper glow comes straight through |
| **Liquid** | Higher saturation, accent-coloured outer glow, slow liquid wallpaper |

---

## Install

Requirements: DeepSeek Harness on a **dark** appearance (`Settings → Appearance → Dark`).
On light themes the skin deliberately stays off instead of half-applying.

```powershell
git clone https://github.com/playzzz01/LM-Glass.git
cd LM-Glass
node build.mjs            # inlines CSS/palettes into lib/client.js
powershell -File install.ps1
```

`install.ps1` registers the plugin as a `link:` dependency of the current profile
(`~/.dsh/profiles/desktop` by default, or whatever `DSH_PROFILE_DIR` points at).
Because it is a link install, later edits only need `node build.mjs` plus a page refresh
(`Ctrl+R`) — no reinstall.

Uninstall: `powershell -File uninstall.ps1`

## Settings reference

| Control | Range | What it does |
|---|---|---|
| Skin on/off | — | Off = stock UI, nothing left behind |
| Theme | 3 | Texture presets |
| Palette | 10 | Hue presets (surface + wallpaper + accents) |
| **Floating panes** | on/off | On = two independent panes with a 12px seam; off = one seamless glass |
| Glass thickness | 8–95% | Opacity of the single glass layer |
| Saturation | 0–2.5 | Saturation of wallpaper and accent colours (computed in JS, no full-screen filter) |
| Blur | 0–60 px | Frosting on the composer and code blocks (0 = no compositing cost) |
| Border | 0–0.50 | Edge line weight |
| Corner radius | 0–64 px | Panel corners |
| Wallpaper brightness | 0–100 | Pre-multiplied into the wallpaper colours (up to 9.3×) |
| Glass exposure | 0–100 | Pre-multiplied into the surface colour (up to 3.2×) |
| Input opacity | 0–100% | Composer transparency, decoupled from the theme |
| Settings opacity | 0–100% | DSH settings window transparency |

---

## How it works

**1. Override host semantic tokens only, never CSS-module hashed class names.**
The same screen shows six different `_root` hashes; punching through class names produces a
patchwork of "one area clear, one area solid" and breaks on any host upgrade.

**2. Exactly one glass layer.**
`--dsw-alias-bg-base` is set to `transparent` and only the outer frame paints glass; every
container stacked underneath is reset. Otherwise three nested `bg-base` surfaces multiply
(0.42³ ≈ 0.81) and the conversation area is always one step darker than the title bar.

**3. Runtime anchors by measured geometry.**
Frame, sidebar, main panel and bottom row are found by size and position (left-most, widest,
shortest) and tagged with `data-lmg-*` attributes — no host class names, no reading of computed
`grid-column-start` values.

**4. No full-screen filters.**
Wallpaper brightness and saturation are pre-multiplied into colour values in JS; the
liquid-wave animation only touches `transform`, so it runs on the compositor without repainting.

## Development

```powershell
node build.mjs               # build lib/client.js (brace check + field check + node --check)
node tools/selftest.mjs      # 36 offline DOM-stub assertions
node tools/discover-test.mjs # 8 structural-discovery assertions
node tools/contrast.mjs      # WCAG-style contrast sweep: 3 themes × 10 palettes
```

`lib/client.js` is a build artifact — edit `src/` and rebuild.

## Layout

```
src/client.js     panel + runtime (placeholder-driven CSS/JSON inlining)
src/theme.css     token mapping + structural rules
src/panel.css     settings panel + sidebar button
src/skins.json    3 themes (texture)
src/tones.json    10 palettes (hue)
tools/            selftest / discovery test / contrast sweep
build.mjs         build + validation
```

## Pairs well with

**[`dsh-token-usage-dsh220`](https://github.com/playzzz01/dsh-token-usage-dsh220)** (community 0.2.2 port of
[hashdiana/dsh-token-usage](https://github.com/hashdiana/dsh-token-usage)) — a session token meter:
context usage, input/output/cache breakdown, throughput and TTFT.

<div align="center">
  <img src="docs/ui-token-usage.jpg" width="720">
</div>

It ships its own opacity/blur knobs. LM Glass now bridges them onto the skin's own surface
colour and blur (`--dsh-token-usage-surface / -opacity / -blur`), so the meter recolours with
every palette instead of staying a fixed grey block, and its blur follows the panel's Blur slider.

## Known limitations

- Only applies to the **dark** appearance (light themes are skipped, never half-applied)
- The Electron window itself is opaque, so "Clear" shows the plugin's own wallpaper, not the OS desktop
- Blur is real `backdrop-filter`; large radii cost more compositing (default 0 = free)

## License

MIT — see [LICENSE](LICENSE).
