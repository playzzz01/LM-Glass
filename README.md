# LM Glass

[![GitHub](https://img.shields.io/badge/GitHub-playzzz01%2FLM--Glass-181717?logo=github)](https://github.com/playzzz01/LM-Glass)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![DSH plugin](https://img.shields.io/badge/dsh-plugin-green)](https://github.com/topics/dsh-plugin)
[![Version](https://img.shields.io/badge/version-1.9.0-blue)](https://github.com/playzzz01/LM-Glass/releases)

**English** · [中文](README.zh-CN.md)

A glassmorphism skin for [DeepSeek Harness](https://github.com/topics/dsh-plugin): one continuous
glass layer, three themes × ten palettes, a slowly drifting liquid-wave wallpaper, two independently
floating panes, and every visual parameter adjustable from an in-app panel.

- Open the panel from the **LM Glass** button at the bottom of the sidebar (draggable, `Esc` closes)
- Every change applies instantly and is remembered
- Turning the skin off restores the stock UI with zero residue

Current version **1.9.0**.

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

Themes only change *texture* (opacity, blur, saturation, glow). Palettes only change *hue*.
They combine freely: 3 × 10 = 30 looks, all adjustable on top.

## Install

Requirements: DeepSeek Harness with a dark appearance (`Settings → Appearance → Dark`).
The skin deliberately refuses to run on light themes instead of half-applying.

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
| Blur | 0–60 px | Frosting on the composer and code blocks (0 = no compositing cost at all) |
| Border | 0–0.50 | Edge line weight |
| Corner radius | 0–64 px | Panel corners |
| Wallpaper brightness | 0–100 | Pre-multiplied into the wallpaper colours (up to 9.3×) |
| Glass exposure | 0–100 | Pre-multiplied into the surface colour (up to 3.2×) |
| Input opacity | 0–100% | Composer transparency, independent of the theme |
| Settings opacity | 0–100% | DSH settings window transparency |

## How it works (short version)

1. **Override host semantic tokens** (`--dsw-alias-*`, `--dsw-specific-*`), never CSS-module
   hashed class names — the same screen shows six different `_root` hashes.
2. **Exactly one glass layer.** `--dsw-alias-bg-base` is set to `transparent` and only the outer
   frame paints glass; every container stacked underneath is reset to transparent. Otherwise
   three nested `bg-base` surfaces multiply into a much darker conversation area.
3. **Runtime structural anchors, by measured geometry.** The frame, sidebar, main panel and
   bottom row are found by size and position (widest/tallest children, left-most first) and tagged
   with `data-lmg-*` attributes. Nothing depends on host class names or hash values.
4. **No full-screen filters.** Wallpaper brightness and saturation are pre-multiplied into colour
   values in JS; the liquid-wave animation only touches `transform`, so it runs on the compositor
   and does not repaint.

## Development

```powershell
node build.mjs               # build lib/client.js (validates braces, fields, node --check)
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

## License

MIT — see [LICENSE](LICENSE).
