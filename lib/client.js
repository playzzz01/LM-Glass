window.__ModuleLoader__.load({
  id: 'LM-Glass',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    // CSS / 主题数据由 build.mjs 以 JSON 字面量注入（不做字符串拼接）
    const VERSION = "1.9.3"
    const THEME_CSS = "/* ============================================================================\n   LM-Glass · 主题层 v11\n\n   三条已经踩过的坑（写在最前面，别再踩）：\n   ① 不碰 CSS Modules 的 hash 类名 —— 改宿主语义 token 才成立。\n   ② 整个应用只允许「一层」玻璃：--dsw-alias-bg-base 置透明，只由最外层 frame 画。\n   ③ 所有\"看起来是表面\"的透明度，必须由 --lmg-veil 派生（不要写死 alpha）。\n      v10 把输入条 0.78、代码块 0.5、菜单 0.86 写死了，所以调厚度时它们不动，\n      观感就是\"只有画布在动、别处不同步\"。\n\n   v11 的派生规则：表面越\"实\"，系数越大，但都挂在 veil 上：\n     画布        veil\n     卡片/设置卡 clamp(veil + .12)\n     输入条      clamp(veil * 1.8)\n     代码块      clamp(veil * 1.9)\n     菜单/浮层   clamp(veil * 2.0)\n   拖\"玻璃厚度\"时，这一整套一起动。\n   ========================================================================== */\n\nhtml[data-lm-glass] {\n  --lmg-base-rgb: 12 16 24;\n  --lmg-side-rgb: 21 25 33;\n  --lmg-edge-rgb: 255 255 255;\n  --lmg-film-rgb: 255 255 255;\n  --lmg-touch-rgb: 255 255 255;\n  --lmg-vignette-rgb: 0 0 0;\n\n  --lmg-veil: .42;\n  --lmg-line: .13;\n  --lmg-radius: 18px;\n  --lmg-blur: 16px;\n  --lmg-bright: 1;\n  --lmg-wall: 1;\n  --lmg-glow: 1;\n  --lmg-sat: 1.06;\n  --lmg-grain: .018;\n  --lmg-input-rgb: 46 56 72;\n\n  --lmg-a-vig: .30;\n  --lmg-a-film1: .045;\n  --lmg-a-film2: .06;\n  --lmg-a-film3: .075;\n  --lmg-a-hover: .07;\n  --lmg-a-active: .11;\n  --lmg-a-recess: .5;\n\n  --lmg-bg1: #070a10;\n  --lmg-bg2: #0d121a;\n  --lmg-a1: #4f8ff7;\n  --lmg-a2: #8b5cf6;\n\n  --lmg-ink-1: #f3f7fd;\n  --lmg-ink-2: #cfd9e7;\n  --lmg-ink-3: #a8b5c7;\n  --lmg-ink-4: #95a3b6;\n  --lmg-ink-5: #7d8a9e;\n  --lmg-ink-onAccent: #ffffff;\n  --lmg-ink-onLight: #0b0f16;\n\n  /* 磨砂颗粒：2px 网格 + 0.5px 半径 —— 细到看不出\"点\"，只看到雾 */\n  --lmg-grain-layer: radial-gradient(\n    rgb(var(--lmg-edge-rgb) / var(--lmg-grain)) .5px,\n    transparent 1px\n  );\n\n  color-scheme: dark;\n}\n\n/* ── 壁纸 ─────────────────────────────────────────────────────────────────── */\nhtml[data-lm-glass] body::before {\n  content: '';\n  position: fixed;\n  inset: 0;\n  z-index: 0;\n  pointer-events: none;\n  background:\n    /* 四角压暗 */\n    radial-gradient(130% 100% at 50% 0%, transparent 46%,\n      rgb(var(--lmg-vignette-rgb) / var(--lmg-a-vig)) 100%),\n    /* 波纹团：大、软、互相干涉 → 液态波纹的观感 */\n    radial-gradient(46% 34% at 26% 28%,\n      color-mix(in srgb, var(--lmg-a1) calc(38% * var(--lmg-glow)), transparent), transparent 68%),\n    radial-gradient(40% 30% at 76% 64%,\n      color-mix(in srgb, var(--lmg-a2) calc(30% * var(--lmg-glow)), transparent), transparent 70%),\n    radial-gradient(34% 44% at 52% 14%,\n      color-mix(in srgb, var(--lmg-a1) calc(24% * var(--lmg-glow)), transparent), transparent 72%),\n    radial-gradient(30% 26% at 12% 82%,\n      color-mix(in srgb, var(--lmg-a2) calc(26% * var(--lmg-glow)), transparent), transparent 70%),\n    radial-gradient(56% 40% at 40% 52%,\n      color-mix(in srgb, var(--lmg-a1) calc(18% * var(--lmg-glow)), transparent), transparent 74%),\n    linear-gradient(168deg, var(--lmg-bg1) 0%, var(--lmg-bg2) 52%, var(--lmg-bg1) 100%);\n  /* 波纹动画只动 transform：走 GPU 合成，不重绘、不掉帧（绝不用 filter: blur）。 */\n  transform: scale(1.2);\n  animation: lmg-wave 64s ease-in-out infinite alternate;\n  will-change: transform;\n}\n\n@keyframes lmg-wave {\n  0%   { transform: translate3d(-3%, -2%, 0) scale(1.18) rotate(-1.6deg); }\n  50%  { transform: translate3d(1.5%, 2%, 0) scale(1.26) rotate(1.4deg); }\n  100% { transform: translate3d(4%, -1.5%, 0) scale(1.14) rotate(-2deg); }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  html[data-lm-glass] body::before { animation: none; }\n}\n\n\n\n/* ── 画布 + 全套表面 token ───────────────────────────────────────────────── */\nhtml[data-lm-glass] body {\n  /* 滚动条彻底不渲染：--dsh-scrollbar-width = 0 → ::-webkit-scrollbar 宽 0。\n     竖向那根、底部横向那根都消失，也不会再占 gutter 的位。 */\n  --dsh-scrollbar-width: 0px;\n  --dsh-scrollbar-track-margin: 0px;\n  --dsh-scrollbar-thumb-border: 0px;\n\n  /* 侧栏内容左右留白：宿主的 --dsh-sidebar-inline-padding 是声明在 SidebarRoot\n     自己身上的（body 级覆盖不到），所以这里挂在结构发现打出的标记上。 */\n  --dsw-alias-bg-base: var(--lmg-canvas, rgb(var(--lmg-base-rgb) / var(--lmg-veil)));\n  --dsw-alias-bg-document-preview: var(--lmg-canvas, rgb(var(--lmg-base-rgb) / var(--lmg-veil)));\n\n  /* 侧栏底恒等于画布：顶栏/侧栏/对话区天然同色 */\n  --dsw-specific-sidebar-fill: transparent;\n\n  /* ── 与 dsh-token-usage 的对接 ──────────────────────────────────────────\n     那个插件（hashdiana 原作，社区 0.2.2 移植版）自己有一套变量钩子：\n       --dsh-token-usage-surface / -opacity / -blur\n     不接的话它的 chip 和面板会用写死的 #1c1e24，换配色时那块永远是死灰。\n     这里把它桥接到本皮肤基色与统一模糊上，图标区和面板就跟着一起变。 */\n  --dsh-token-usage-surface: rgb(var(--lmg-input-rgb));\n  --dsh-token-usage-opacity: calc(var(--lmg-veil) + .34);\n  --dsh-token-usage-blur: var(--lmg-blur);\n\n  /* ── 抬起面（膜）：气泡 / 行 / 选中态 ── */\n  --dsw-alias-bg-layer-1: rgb(var(--lmg-film-rgb) / var(--lmg-a-film1));\n  --dsw-alias-bg-layer-2: rgb(var(--lmg-film-rgb) / var(--lmg-a-film2));\n  --dsw-alias-bg-layer-3: rgb(var(--lmg-film-rgb) / var(--lmg-a-film3));\n  --dsw-alias-bg-module-platform: rgb(var(--lmg-film-rgb) / var(--lmg-a-film1));\n  --dsw-alias-bg-multi-select: rgb(var(--lmg-film-rgb) / var(--lmg-a-film2));\n  --dsw-alias-bg-skeleton: rgb(var(--lmg-film-rgb) / var(--lmg-a-film1));\n  --dsw-specific-tip: rgb(var(--lmg-film-rgb) / var(--lmg-a-film1));\n  --dsw-specific-selector: rgb(var(--lmg-film-rgb) / var(--lmg-a-film2));\n\n  /* 卡片 / 设置卡：veil + .2 —— 内容表面永远比画布实一档，且随厚度同步 */\n  --dsw-alias-card-fill: rgb(var(--lmg-base-rgb) / clamp(.2, calc(var(--lmg-veil) + .02), .82));\n  --dsw-alias-card-fill-hover: rgb(var(--lmg-base-rgb) / clamp(.35, calc(var(--lmg-veil) + .28), .97));\n  --dsw-alias-card-tile-fill: rgb(var(--lmg-film-rgb) / var(--lmg-a-film2));\n  --dsw-alias-settings-card-fill: rgb(var(--lmg-base-rgb) / clamp(.3, calc(var(--lmg-veil) + .2), .95));\n  --dsw-alias-settings-card-stroke: rgb(var(--lmg-edge-rgb) / calc(var(--lmg-line) * .9));\n\n  /* 下沉面：代码块 —— 用**配色基色**（不是纯黑）。\n     v13 用 vignette(纯黑) 做底 → 代码块变成一块死黑，跟主题配色完全脱节。 */\n  --dsw-alias-markdown-code-block: rgb(var(--lmg-base-rgb) / clamp(.9, calc(var(--lmg-veil) * 2.4), 1));\n  --dsw-alias-markdown-code-block-banner: rgb(var(--lmg-base-rgb) / clamp(.3, calc(var(--lmg-veil) + .2), .95));\n  --dsw-alias-markdown-inline-code: rgb(var(--lmg-vignette-rgb) / clamp(.2, calc(var(--lmg-veil) + .1), .66));\n  --dsw-alias-markdown-tag: rgb(var(--lmg-film-rgb) / var(--lmg-a-film2));\n  --dsw-alias-markdown-citation: rgb(var(--lmg-film-rgb) / var(--lmg-a-film1));\n  --dsw-alias-markdown-placeholder: rgb(var(--lmg-film-rgb) / var(--lmg-a-film1));\n  --dsw-alias-markdown-code-segment-selected: rgb(var(--lmg-film-rgb) / var(--lmg-a-film2));\n  --dsw-alias-markdown-code-segment-unselected: rgb(var(--lmg-film-rgb) / var(--lmg-a-film1));\n  --dsw-alias-turn-trigger-bg: rgb(var(--lmg-film-rgb) / var(--lmg-a-film1));\n  --dsw-alias-turn-trigger-bg-hover: rgb(var(--lmg-touch-rgb) / var(--lmg-a-hover));\n  --dsw-alias-json-tree-hover: rgb(var(--lmg-touch-rgb) / .05);\n\n  /* 输入条 —— veil × 1.9（≥0.35） */\n  --dsw-specific-input-major: rgb(var(--lmg-input-rgb) / var(--lmg-input-alpha, .55));\n  --dsw-specific-login-input: rgb(var(--lmg-base-rgb) / clamp(.32, calc(var(--lmg-veil) * 1.7), .94));\n  --dsw-specific-file-upload-track: rgb(var(--lmg-edge-rgb) / .10);\n\n  /* 气泡 */\n  --dsw-specific-bubble: rgb(var(--lmg-film-rgb) / var(--lmg-a-film3));\n  --dsw-specific-bubble-highlight: rgb(var(--lmg-film-rgb) / calc(var(--lmg-a-film3) * 1.5));\n\n  /* 浮层 —— veil × 2.1（≥0.5）。bg-overlay 是弹层/设置窗的内层底，\n     之前给到 84% 太实，叠在覆盖页上就成了实心板 → 降到 55%。 */\n  --dsw-alias-bg-overlay: rgb(var(--lmg-base-rgb) / clamp(.35, calc(var(--lmg-veil) * 1.4), .8));\n  --dsw-menu-surface-fill: rgb(var(--lmg-base-rgb) / clamp(.5, calc(var(--lmg-veil) * 2.1), .97));\n  --dsw-specific-menu: var(--dsw-menu-surface-fill);\n  --dsw-alias-menu-group-header-fill: rgb(var(--lmg-base-rgb) / clamp(.45, calc(var(--lmg-veil) * 2.1), .96));\n  --dsw-alias-hovercard-bg: rgb(var(--lmg-base-rgb) / clamp(.4, calc(var(--lmg-veil) * 2), .95));\n  --dsw-alias-tooltip-bg: rgb(var(--lmg-base-rgb) / clamp(.4, calc(var(--lmg-veil) * 2), .95));\n  --dsw-alias-toast-bg: rgb(var(--lmg-base-rgb) / clamp(.4, calc(var(--lmg-veil) * 2), .95));\n  --dsw-alias-bg-mask-1: rgb(4 6 10 / .18);\n  --dsw-alias-bg-mask-2: rgb(4 6 10 / .12);\n  --dsw-alias-bg-mask-3: rgb(3 5 8 / .34);\n  --dsw-alias-bg-mask-drop: rgb(4 6 10 / .5);\n\n  /* ── 描边 ── */\n  --dsw-alias-border-l1: rgb(var(--lmg-edge-rgb) / calc(var(--lmg-line) * .45));\n  --dsw-alias-border-l2: rgb(var(--lmg-edge-rgb) / calc(var(--lmg-line) * .8));\n  --dsw-alias-border-l2-darkmode-thin: rgb(var(--lmg-edge-rgb) / calc(var(--lmg-line) * .7));\n  --dsw-alias-border-l3: rgb(var(--lmg-edge-rgb) / var(--lmg-line));\n  --dsw-alias-border-l4: rgb(var(--lmg-edge-rgb) / calc(var(--lmg-line) * 1.5));\n  --dsw-alias-border-inverted: rgb(var(--lmg-edge-rgb) / calc(var(--lmg-line) * .6));\n  --dsw-alias-border-inverted2: rgb(var(--lmg-edge-rgb) / calc(var(--lmg-line) * 1.1));\n  --dsw-alias-border-selected: var(--lmg-a1);\n  --dsw-elevation-stroke-color: rgb(var(--lmg-edge-rgb) / calc(var(--lmg-line) * .9));\n\n  /* ── 文字 ── */\n  --dsw-alias-label-primary: var(--lmg-ink-1);\n  --dsw-alias-label-primary-bluish: var(--lmg-ink-1);\n  --dsw-alias-label-primary-dimmed: var(--lmg-ink-1);\n  --dsw-alias-label-secondary: var(--lmg-ink-2);\n  --dsw-alias-label-tertiary: var(--lmg-ink-3);\n  --dsw-alias-label-caption: var(--lmg-ink-4);\n  --dsw-alias-label-dimmed: var(--lmg-ink-5);\n  --dsw-alias-label-on-color: var(--lmg-ink-onAccent);\n  --dsw-alias-label-primary-inverted: var(--lmg-ink-onLight);\n  --dsw-alias-label-primary-foreground: var(--lmg-ink-onAccent);\n  --dsw-alias-label-shimmer: color-mix(in srgb, var(--lmg-ink-1) 42%, transparent);\n  --dsw-alias-menu-icon: var(--lmg-ink-2);\n\n  /* ── 交互态 ── */\n  --dsw-alias-interactive-bg-hover: rgb(var(--lmg-touch-rgb) / var(--lmg-a-hover));\n  --dsw-alias-interactive-bg-active: rgb(var(--lmg-touch-rgb) / var(--lmg-a-active));\n  --dsw-alias-interactive-bg-hover-solid: rgb(var(--lmg-touch-rgb) / calc(var(--lmg-a-active) * 1.2));\n  --dsw-alias-interactive-bg-hover-accent: rgb(var(--lmg-touch-rgb) / calc(var(--lmg-a-active) * 2));\n  --dsw-alias-interactive-bg-hover-danger: rgb(242 90 90 / .16);\n\n  /* ── 强调色 ── */\n  --dsw-alias-brand-primary: var(--lmg-a1);\n  --dsw-alias-brand-primary-invert: var(--lmg-ink-onLight);\n  --dsw-alias-brand-primary-new-colorprimary-new-color: var(--lmg-a1);\n  --dsw-alias-brand-text: var(--lmg-ink-1);\n  --dsw-alias-state-business-primary: var(--lmg-a1);\n  --dsw-alias-state-business-tertiary: color-mix(in srgb, var(--lmg-a1) 24%, transparent);\n  --dsw-alias-button-primary-fill: var(--lmg-a1);\n  --dsw-alias-button-primary-hover: color-mix(in srgb, var(--lmg-a1) 84%, var(--lmg-ink-1));\n  --dsw-alias-button-primary-dimmed: rgb(var(--lmg-film-rgb) / var(--lmg-a-film2));\n  --dsw-alias-button-info-fill: var(--lmg-a1);\n  --dsw-alias-button-info-hover: color-mix(in srgb, var(--lmg-a1) 82%, #ffffff);\n  --dsw-alias-link: color-mix(in srgb, var(--lmg-a1) 76%, var(--lmg-ink-1));\n  --dsw-alias-trajectory-accent: var(--lmg-a1);\n  --dsw-alias-toast-action: color-mix(in srgb, var(--lmg-a1) 76%, var(--lmg-ink-1));\n\n  /* 次级按钮 */\n  --dsw-alias-button-floating-fill: rgb(var(--lmg-film-rgb) / var(--lmg-a-film2));\n  --dsw-alias-button-floating-hover: rgb(var(--lmg-touch-rgb) / var(--lmg-a-active));\n  --dsw-alias-button-elevated-fill: rgb(var(--lmg-film-rgb) / var(--lmg-a-film2));\n  --dsw-alias-button-ghost-active-fill: rgb(var(--lmg-film-rgb) / var(--lmg-a-film3));\n  --dsw-alias-button-ghost-active-hover: rgb(var(--lmg-touch-rgb) / calc(var(--lmg-a-active) * 1.2));\n  --dsw-alias-button-ghost-active-border: rgb(var(--lmg-edge-rgb) / calc(var(--lmg-line) * 1.6));\n  --dsw-alias-button-contrast-fill: var(--lmg-a1);\n  --dsw-alias-switch-thumb: #ffffff;\n\n  /* 工具栏 / 窗口控制按钮：宿主深色值是\"灰 50%\"，在玻璃上就是一块死灰。\n     压到几乎透明，只保留悬停反馈。 */\n  --dsw-alias-button-tool-bar-fill: rgb(var(--lmg-film-rgb) / .03);\n  --dsw-alias-button-tool-bar-hover: rgb(var(--lmg-touch-rgb) / calc(var(--lmg-a-active) * .9));\n  --dsw-alias-button-tool-bar-fill-invisible: transparent;\n\n  /* 侧栏导航选中 */\n  --dsw-specific-sidebar-nav-item-active: rgb(var(--lmg-film-rgb) / var(--lmg-a-film2));\n  --dsw-specific-sidebar-nav-item-active-accent: rgb(var(--lmg-film-rgb) / var(--lmg-a-film3));\n  --dsw-specific-sidebar-right-flash: color-mix(in srgb, var(--lmg-a1) 55%, transparent);\n  --dsw-specific-guide-hero: rgb(var(--lmg-film-rgb) / var(--lmg-a-film1));\n\n  /* 滚动条 token 仍给（有些组件读它做光条），但宽度已为 0，不会渲染 */\n  --dsw-alias-scrollbar-bg-l1: rgb(var(--lmg-edge-rgb) / .0);\n  --dsw-alias-scrollbar-hover-l1: rgb(var(--lmg-edge-rgb) / .28);\n  --dsw-alias-scrollbar-bg-l2: rgb(var(--lmg-edge-rgb) / .0);\n  --dsw-alias-scrollbar-hover-l2: rgb(var(--lmg-edge-rgb) / .28);\n\n  /* 状态色 */\n  --dsw-alias-state-success-tertiary: color-mix(in srgb, var(--dsw-static-green-500) 22%, transparent);\n  --dsw-alias-state-warn-tertiary: color-mix(in srgb, var(--dsw-static-amber-500) 20%, transparent);\n  --dsw-alias-state-idle-primary: rgb(var(--lmg-edge-rgb) / .22);\n\n  /* 圆角 */\n  --dsw-radius-xs: calc(var(--lmg-radius) * .22);\n  --dsw-radius-sm: calc(var(--lmg-radius) * .45);\n  --dsw-radius-md: calc(var(--lmg-radius) * .66);\n  --dsw-radius-lg: calc(var(--lmg-radius) * .88);\n  --dsw-radius-xl: calc(var(--lmg-radius) * 1.1);\n  --dsw-radius-panel: calc(var(--lmg-radius) * 1.5);\n\n  /* 浮起阴影 —— 强度全部由「全局阴影」这一个旋钮驱动（0-100 → 0-1） */\n  --dsw-elevation-soft:\n    0 0 0 .5px rgb(var(--lmg-edge-rgb) / calc(var(--lmg-line) * .8)),\n    0 12px 34px -18px rgb(0 0 0 / calc(var(--lmg-shadow) * .8)),\n    inset 0 1px 0 rgb(var(--lmg-film-rgb) / calc(var(--lmg-line) * .55));\n  --dsw-elevation-panel:\n    0 0 0 .5px rgb(var(--lmg-edge-rgb) / calc(var(--lmg-line) * .9)),\n    0 18px 48px -22px rgb(0 0 0 / calc(var(--lmg-shadow) * .85)),\n    inset 0 1px 0 rgb(var(--lmg-film-rgb) / calc(var(--lmg-line) * .6));\n  --dsw-elevation-prominent:\n    0 0 0 .5px rgb(var(--lmg-edge-rgb) / var(--lmg-line)),\n    0 22px 60px -24px rgb(0 0 0 / calc(var(--lmg-shadow) * .9)),\n    inset 0 1px 0 rgb(var(--lmg-film-rgb) / calc(var(--lmg-line) * .7));\n\n  /* 悬浮几何（14:12 那版的数值）：外扩 12 / 缝 12 / 双侧短投影 ——\n     这套组合是唯一实测\"竖条消失\"的，不要随意改。 */\n  --lmg-seam: 12px;\n  --lmg-gap: 12px;\n  --lmg-shadow: 0.5;\n}\n\n/* ── 结构层 ─────────────────────────────────────────────────────────────── */\n\n/* 画布层：结构发现成功时 --lmg-canvas = transparent（画布让位给悬浮片），\n   失败时回落到玻璃色（不至于整个界面只剩壁纸）。\n   —— 这是上一版的做法，已按你的选择回滚回来。 */\n/* 画布层：**不铺颗粒**。悬浮模式下画布虽然透明，但如果这一层还带着 grain 点阵，\n   整个窗口就会蒙上一层 2px 细点（\"背景有很细微的颗粒\"就是这么来的）。\n   颗粒只留给卡片，靠「磨砂度」调节。 */\nhtml[data-lm-glass] [data-lmg-frame] {\n  background: var(--lmg-canvas, rgb(var(--lmg-base-rgb) / var(--lmg-veil))) !important;\n  background-size: auto !important;\n  /* 第二行（状态栏那一行）直接压成 0 高度：它的内容其实住在主面板内部，\n     这一行空着会撑出 20-30px 的空白 —— 底部间距就是这么来的。\n     用 grid 行定义来压，比给子元素设 max-height 可靠（不依赖底部行被识别）。 */\n  grid-template-rows: minmax(0, 1fr) 0px !important;\n}\n\n/* 标题栏区域里被识别出来的小元素（窗口控制按钮那一块的底）：一律清底，\n   让壁纸直接透上来，图标保持可见。 */\nhtml[data-lm-glass] [data-lmg-notitle] {\n  background: transparent !important;\n  box-shadow: none !important;\n  border: 0 !important;\n}\n\n/* 复位宿主重复上色，并**去掉列边框**：\n   宿主 .sidebarCol 上有一条真实的 0.5px 右边框（border-l3）——那才是\"竖条\"\n   的硬来源之一：它不随任何滑块变化，所以看起来\"滑块没效果\"。 */\nhtml[data-lm-glass] [data-lmg-sidebar],\nhtml[data-lm-glass] [data-lmg-sidebar-inner],\nhtml[data-lm-glass] [data-lmg-center],\nhtml[data-lm-glass] [data-lmg-main],\nhtml[data-lm-glass] [data-lmg-conv] {\n  background: transparent !important;\n  border: 0 !important;\n}\n\n/* 侧栏内容左右留白：8 → 14（更宽），解决\"内容顶到边\"。\n   SidebarRoot 把 --dsh-sidebar-inline-padding 声明在自己身上，所以只能\n   挂在结构发现打出的标记上，body 级覆盖不到。 */\nhtml[data-lm-glass] [data-lmg-sidebar-inner] {\n  --dsh-sidebar-inline-padding: calc(8px + 6px);\n  /* 滚动条宽度已清零，但 scrollbar-gutter:stable 仍会预留一条占位，\n     表现为右侧莫名多出 16px（左右留白不对称、内容顶边）。 */\n  scrollbar-gutter: auto !important;\n}\n\n/* 外框里的**杂项子元素**（拖动手柄 handle、浮层容器等）：一律清底。\n   这些元素自带一条 8px 左右的窄背景，正好落在两片之间，看起来就是\n   \"一条删不掉的暗带/竖条\"，而且它们不读 --lmg-shadow，所以怎么拖阴影\n   滑块都没反应。 */\nhtml[data-lm-glass] [data-lmg-frame] > *:not([data-lmg-sidebar]):not([data-lmg-center]):not([data-lmg-bottom]) {\n  background: transparent !important;\n  box-shadow: none !important;\n  border: 0 !important;\n  outline: 0 !important;\n}\n\n/* 两片悬浮：**无条件生效**。几何恢复成 14:12 那版（实测\"竖条消失\"的唯一组合）：\n   外距左右各 8、侧栏向右外扩 12、两块之间 12px 缝、双侧短投影压缝。 */\nhtml[data-lm-glass] [data-lmg-sidebar] {\n  position: relative;\n  z-index: 2;\n  margin: 8px calc(var(--lmg-seam) * -1) 2px 8px;\n  /* 侧栏内容右侧补 10px：宿主的 inline padding 只在左侧生效，\n     不补的话内容会贴到右边缘。 */\n  padding-right: 10px !important;\n  box-sizing: border-box !important;\n  border: 0 !important;\n  border-radius: calc(var(--lmg-radius) * .85);\n  background: rgb(var(--lmg-base-rgb) / var(--lmg-veil)) !important;\n  box-shadow:\n    calc(var(--lmg-gap) / 2) 0 14px -6px rgb(0 0 0 / var(--lmg-shadow)),\n    0 10px 22px -16px rgb(0 0 0 / calc(var(--lmg-shadow) * .5)) !important;\n}\n\nhtml[data-lm-glass] [data-lmg-center] {\n  position: relative;\n  z-index: 1;\n  /* 左缘 = seam + gap，与侧栏右缘（= seam）隔开 gap */\n  margin: 8px 8px 2px calc(var(--lmg-seam) + var(--lmg-gap));\n  border: 0 !important;\n  border-radius: calc(var(--lmg-radius) * .85);\n  background: rgb(var(--lmg-base-rgb) / var(--lmg-veil)) !important;\n  box-shadow:\n    calc(var(--lmg-gap) / -2) 0 14px -6px rgb(0 0 0 / var(--lmg-shadow)),\n    0 10px 22px -16px rgb(0 0 0 / calc(var(--lmg-shadow) * .5)) !important;\n}\n\n/* 磨砂颗粒：已移除。\n   2px 重复点阵无论怎么画，看起来都是规则格子而不是噪声，而且全屏一层本身就贵。\n   质感改为由「描边 + 玻璃厚度」表达，不再有颗粒层。 */\n\n/* 模糊 = 0 时把所有 backdrop-filter 摘掉：窗口拖动/滚动时不再整片重算 */\nhtml[data-lm-glass][data-lmg-noblur] pre,\nhtml[data-lm-glass][data-lmg-noblur] [data-composer-card],\nhtml[data-lm-glass][data-lmg-noblur] [data-lmg-card],\nhtml[data-lm-glass][data-lmg-noblur] [data-lmg-conv] :has(> pre) {\n  -webkit-backdrop-filter: none !important;\n  backdrop-filter: none !important;\n}\n\n/* 单侧关闭悬浮：那一块变成\"贴着画布的一块\" —— 无外距、无圆角、无投影，\n   自己画画布同款玻璃，所以看不出边界。 */\nhtml[data-lm-glass][data-lmg-nolfloat] [data-lmg-sidebar] {\n  margin: 0 !important;\n  border-radius: 0 !important;\n  box-shadow: none !important;\n  background: rgb(var(--lmg-base-rgb) / var(--lmg-veil)) !important;\n}\n\nhtml[data-lm-glass][data-lmg-norfloat] [data-lmg-center] {\n  margin: 0 !important;\n  border-radius: 0 !important;\n  box-shadow: none !important;\n  background: rgb(var(--lmg-base-rgb) / var(--lmg-veil)) !important;\n}\n\n/* 底部那一行（状态栏所在行）：铺同一层玻璃，并且**压掉多余高度** ——\n   它内容为空时仍会撑出一整条空白，那就是你看到的\"底部间距太大\"。 */\nhtml[data-lm-glass] [data-lmg-bottom] {\n  margin: 0;\n  padding: 0 !important;\n  min-height: 0 !important;\n  max-height: 0 !important;\n  overflow: hidden !important;\n  border-radius: calc(var(--lmg-radius) * .85);\n  background: rgb(var(--lmg-base-rgb) / var(--lmg-veil)) !important;\n}\n\n/* 液态玻璃：同样的几何 + 一圈强调色外发光 */\n/* 液态玻璃：**继承同一套小投影**（不要在这里另写一份大的，否则三个主题\n   的阴影表现会不一致 —— 实测就是只有两个主题出现大暗带）+ 一圈外发光。 */\nhtml[data-lm-glass='liquid'] [data-lmg-sidebar],\nhtml[data-lm-glass='liquid'] [data-lmg-center] {\n  box-shadow:\n    calc(var(--lmg-gap) / 2) 0 14px -6px rgb(0 0 0 / var(--lmg-shadow)),\n    0 0 40px -18px color-mix(in srgb, var(--lmg-a1) 62%, transparent) !important;\n}\n\n/* 对话框/弹窗（插件安装、确认框等）：真实类名形如\n   _dialog_1ytzq_33_V7pF8G_installDialog，底色是 #FFFFFF11（7% 白），\n   背后文字几乎是清醒的 —— 这里补一层跟随「模糊」滑块的磨砂。 */\nhtml:not([data-lmg-off]) [class*=\"_dialog_\"],\nhtml:not([data-lmg-off]) [class*=\"installDialog\"] {\n  background: rgb(var(--lmg-base-rgb) / clamp(.42, calc(var(--lmg-veil) + .18), .9)) !important;\n  -webkit-backdrop-filter: blur(min(var(--lmg-blur), 24px)) saturate(1.2) !important;\n  backdrop-filter: blur(min(var(--lmg-blur), 24px)) saturate(1.2) !important;\n}\n\n/* 对话框内的分区容器（_body_ 之类）不再自己铺底，让上面那层的磨砂透出来 */\nhtml:not([data-lmg-off]) [class*=\"_dialog_\"] [class*=\"_body_\"],\nhtml:not([data-lmg-off]) [class*=\"_dialog_\"] [class*=\"_header_\"],\nhtml:not([data-lmg-off]) [class*=\"_dialog_\"] [class*=\"_footer_\"] {\n  background: transparent !important;\n}\n\n/* 对话框内的分组框（fieldset，例如「从哪个 npm 下载插件」那组\n   fieldset#rpk…_registry，440×210，底色 #FFFFFF11）：同样补磨砂。 */\n/* 「从哪个 npm 下载插件」分组框。真实 DOM（DevTools 实测）：\n     <fieldset id=\"rlot\" class=\"V7pFBG_registry\" data-install-registry=\"true\"\n               aria-label=\"从哪个 npm 下载插件\" style=\"position: relative…\">\n   注意：类名里 registry 前面只有一条下划线（V7pFBG_registry），写成 \"_registry_\"\n   永远匹配不到；它父级是 _root_Iytvq_6，也不是 _dialog_。\n   所以直接用宿主给的语义属性 data-install-registry，再补一条宽松的 class 兜底。 */\nhtml:not([data-lmg-off]) fieldset[data-install-registry],\nhtml:not([data-lmg-off]) [data-install-registry],\nhtml:not([data-lmg-off]) [class*=\"registry\" i] {\n  background: rgb(var(--lmg-base-rgb) / clamp(.34, calc(var(--lmg-veil) + .1), .86)) !important;\n  -webkit-backdrop-filter: blur(min(var(--lmg-blur), 24px)) saturate(1.2) !important;\n  backdrop-filter: blur(min(var(--lmg-blur), 24px)) saturate(1.2) !important;\n  border-radius: calc(var(--lmg-radius) * .7);\n}\n\n/* 该分组框内部的提示条/说明块不要各自铺不透明底，否则磨砂被压成灰板 */\nhtml:not([data-lmg-off]) [data-install-registry] [role=\"radiogroup\"],\nhtml:not([data-lmg-off]) [data-install-registry] [class*=\"_note_\"],\nhtml:not([data-lmg-off]) [data-install-registry] [class*=\"_tip_\"] {\n  background: transparent !important;\n}\n\n/* 行内代码（消息里的 `xxx`、面板上的版本徽章等）：宿主用 #00000085 死黑底，\n   在深色玻璃上像一块贴纸。改成跟随配色的半透明底 + 细描边。\n   用 :not(pre) 限定，代码块内部的 code 不受影响（那边另有 pre 规则）。 */\nhtml[data-lm-glass] :not(pre) > code {\n  background: rgb(var(--lmg-base-rgb) / clamp(.18, calc(var(--lmg-veil) * .55), .46)) !important;\n  border: 1px solid rgb(var(--lmg-edge-rgb) / calc(var(--lmg-line) * .45));\n  border-radius: calc(var(--lmg-radius) * .38);\n}\n\n/* 代码块容器（pre 的直接父）：它自己才是那个带底的卡片。\n   给它半透明 + 同一套模糊，否则模糊的是它背后一层平色，永远看不出磨砂。 */\nhtml[data-lm-glass] [data-lmg-conv] :has(> pre) {\n  background: rgb(var(--lmg-base-rgb) / clamp(.42, calc(var(--lmg-veil) * 1.5), .88)) !important;\n  -webkit-backdrop-filter: blur(min(var(--lmg-blur), 24px)) saturate(1.2);\n  backdrop-filter: blur(min(var(--lmg-blur), 24px)) saturate(1.2);\n}\n\n/* 对话区的卡片（工具调用卡 / 文件变更卡 …）：统一加磨砂。\n   这类卡片自己有底，模糊加在 pre 上永远看不见 —— 必须加在卡片本身。\n   blur = 0 时由 [data-lmg-noblur] 整条摘掉，零开销。 */\nhtml[data-lm-glass] [data-lmg-card] {\n  -webkit-backdrop-filter: blur(min(var(--lmg-blur), 24px)) saturate(1.15);\n  backdrop-filter: blur(min(var(--lmg-blur), 24px)) saturate(1.15);\n}\n\n/* 代码块：自带一层底 + 模糊（跟随面板的「模糊」滑块）。\n   shiki.css 只定义了 --shiki-background 这个变量，真正上色由组件负责；\n   组件若不画，pre 就是全透明 —— 这就是\"代码区域完全透明\"的来源。\n   所以这里直接给 pre 一个底（跟随配色，不是死黑）。 */\nhtml[data-lm-glass] pre {\n  background: rgb(var(--lmg-base-rgb) / clamp(.9, calc(var(--lmg-veil) * 2.4), 1)) !important;\n  border-radius: calc(var(--lmg-radius) * .5);\n  -webkit-backdrop-filter: blur(min(var(--lmg-blur), 10px)) saturate(1.25);\n  backdrop-filter: blur(min(var(--lmg-blur), 10px)) saturate(1.25);\n}\n\n/* 设置窗口：直接命中宿主的公开属性，不依赖 JS 打标记，窗口一出现就是正确样式。\n   背景透明度由面板里的「设置页不透明度」控制，模糊跟随「模糊」滑块。\n   只在这一层做 backdrop-filter（不再给内部每张卡片各加一层），避免多层合成出灰边。 */\nhtml[data-lm-glass] [data-shortcut-modal=\"settings\"] {\n  background-color: rgb(var(--lmg-base-rgb) / var(--lmg-page-alpha, .3)) !important;\n  -webkit-backdrop-filter: blur(min(var(--lmg-blur), 24px)) saturate(1.15) !important;\n  backdrop-filter: blur(min(var(--lmg-blur), 24px)) saturate(1.15) !important;\n}\n\n/* 设置窗口左侧导航（真实类名形如 Ax9G9G_nav / Ax9s9G_options）：\n   它们各自带一层半透明底，叠在窗口底色上会把模糊压成\"灰板\"，这里让它们透出去。 */\nhtml[data-lm-glass] [data-shortcut-modal=\"settings\"] [class*=\"_nav_\"],\nhtml[data-lm-glass] [data-shortcut-modal=\"settings\"] [class*=\"_options_\"] {\n  background: transparent !important;\n}\n\n/* 会话列表的悬停预览卡：宿主真实类是\n     <span class=\"_portal_16f9f_95\"> <div class=\"_card_16f9f_9__preview_16f9f_51\">\n   它的底色来自 --dsw-alias-bg-base（所以能被「背景亮度/曝光度」控制），\n   但自身没有 backdrop-filter —— 这就是\"有底色、拖模糊滑块却不动\"的原因。\n   !important 必须有：宿主给这些容器写了 backdrop-filter: none。 */\nhtml:not([data-lmg-off]) [class*=\"_preview_\"][class*=\"_card_\"],\nhtml:not([data-lmg-off]) [class*=\"_portal_\"] > [class*=\"_preview_\"],\nhtml:not([data-lmg-off]) [class*=\"_preview_\"][class*=\"_card_\"] [class*=\"_body_\"],\nhtml:not([data-lmg-off]) [class*=\"_preview_\"][class*=\"_card_\"] [class*=\"_header_\"] {\n  -webkit-backdrop-filter: blur(min(var(--lmg-blur), 24px)) saturate(1.2) !important;\n  backdrop-filter: blur(min(var(--lmg-blur), 24px)) saturate(1.2) !important;\n}\n\n/* 会话项的\"对话预览\"小卡：真实类名是 _card_16f9f_9__copyable_16f9f_9_20\n   （244×120，底色 #121D39D6）—— 它和上面的大预览不是一个类，所以单独命中。\n   底色 alpha 0.84 太实，模糊会看不出来，这里一起降到跟随玻璃厚度。 */\nhtml:not([data-lmg-off]) [class*=\"_card_\"][class*=\"_copyable_\"] {\n  background: rgb(var(--lmg-base-rgb) / clamp(.34, calc(var(--lmg-veil) + .12), .82)) !important;\n  -webkit-backdrop-filter: blur(min(var(--lmg-blur), 24px)) saturate(1.2) !important;\n  backdrop-filter: blur(min(var(--lmg-blur), 24px)) saturate(1.2) !important;\n}\n\n/* 浮层（tooltip 等）：宿主用 --dsw-alias-bg-base 当底色，\n   而这个变量因为「单层玻璃」被置成 transparent —— 浮层就跟着全透明了。\n   这里给它们单独补回底色 + 模糊，用宿主/通用属性兜底。 */\nhtml:not([data-lmg-off]) [role=\"tooltip\"],\nhtml:not([data-lmg-off]) [data-slot=\"tooltip\"],\nhtml:not([data-lmg-off]) [data-tooltip-content],\nhtml:not([data-lmg-off]) [data-popper-placement],\nhtml:not([data-lmg-off]) [data-radix-popper-content-wrapper] > * {\n  background: rgb(var(--lmg-base-rgb) / clamp(.55, calc(var(--lmg-veil) + .28), .95)) !important;\n  -webkit-backdrop-filter: blur(min(var(--lmg-blur), 16px)) saturate(1.2);\n  backdrop-filter: blur(min(var(--lmg-blur), 16px)) saturate(1.2);\n  border: 1px solid rgb(var(--lmg-edge-rgb) / calc(var(--lmg-line) * .8));\n  border-radius: calc(var(--lmg-radius) * .7);\n}\n\n/* 输入条：唯一值得付模糊代价的滚动表面。\n   注意这里**不依赖 [data-lm-glass]**：宿主重渲染时 body 的深色属性会短暂消失，\n   皮肤根属性一旦被摘，这条就跟着失效 —— 表现就是\"输入框模糊时不时没了\"。\n   改用 [data-lmg-off] 作反向开关：只有明确关闭皮肤时才会出现该属性。 */\nhtml:not([data-lmg-off]) [data-composer-card] {\n  /* 输入框磨砂：直接吃面板的「模糊」滑块（0 = 不糊、也没有合成开销） */\n  -webkit-backdrop-filter: blur(min(var(--lmg-blur), 24px)) saturate(1.15);\n  backdrop-filter: blur(min(var(--lmg-blur), 24px)) saturate(1.15);\n}\nhtml[data-lm-glass] [data-composer-card] {\n  border: 1px solid rgb(var(--lmg-edge-rgb) / calc(var(--lmg-line) * .9)) !important;\n}\n\n/* 输入条座位渐隐带 */\nhtml[data-lm-glass] [data-lmg-seat] {\n  background: linear-gradient(\n    180deg,\n    rgb(var(--lmg-base-rgb) / 0) 0px,\n    rgb(var(--lmg-base-rgb) / var(--lmg-veil)) 36px\n  ) !important;\n}\n\n/* 焦点环 / 选区 */\nhtml[data-lm-glass] :focus-visible {\n  outline-color: color-mix(in srgb, var(--lmg-a1) 70%, transparent);\n}\n\nhtml[data-lm-glass] ::selection {\n  background: color-mix(in srgb, var(--lmg-a1) 38%, transparent);\n}\n\n/* 拖拽布局（侧栏宽度 / 窗口边缘）期间把模糊降档：\n   页面挂着 20 处 backdrop-filter，每帧重排都要重算，拖边缘会拖成幻灯片。\n   降到 4px 既保留毛玻璃观感又几乎不耗算力，松手立刻恢复。 */\nhtml[data-lmg-dragging] {\n  --lmg-blur: 4px !important;\n}"
    const PANEL_CSS = "/* ============================================================================\n   LM-Glass · 设置面板 & 侧栏按钮\n\n   面板是\"皮肤自己的界面\"，所以按宿主的 token 取色，深浅主题都不会突兀；\n   但它自身要够实（0.72 + 26px 模糊），否则在辉光上读不清。\n   ========================================================================== */\n\n.lmg-dock {\n  position: fixed;\n  right: 18px;\n  bottom: 18px;\n  z-index: 960;\n  width: 336px;\n  max-width: calc(100vw - 24px);\n  max-height: min(78vh, 720px);\n  display: flex;\n  flex-direction: column;\n  box-sizing: border-box;\n  isolation: isolate;\n  overflow: hidden;\n  border-radius: 20px;\n  background: rgb(var(--lmg-base-rgb, 18 23 32) / .84);\n  border: 1px solid rgb(var(--lmg-edge-rgb, 255 255 255) / .16);\n  /* 面板本身不再做 backdrop-filter：这一层悬浮在整块界面上，每帧都要重新采样\n     下方内容，是\"整页都卡\"的主要来源之一。背景已经 84% 不透明，模糊了也看不出。 */\n  box-shadow:\n    0 24px 64px -28px rgb(0 0 0 / .92),\n    0 0 0 .5px rgb(255 255 255 / .06),\n    inset 0 1px 0 rgb(255 255 255 / .12);\n  color: var(--dsw-alias-label-primary, #f1f5fb);\n  font-family: var(--dsw-font-family, system-ui, sans-serif);\n  font-size: 12.5px;\n  line-height: 1.6;\n  letter-spacing: 0;\n  /* 隐藏用 visibility + opacity，不用 display，保留过渡 */\n  opacity: 0;\n  visibility: hidden;\n  transform: translateY(10px) scale(.98);\n  transform-origin: 100% 100%;\n  transition:\n    opacity .22s cubic-bezier(.22, 1, .36, 1),\n    transform .28s cubic-bezier(.22, 1, .36, 1),\n    visibility 0s linear .28s;\n}\n\n.lmg-dock.open {\n  opacity: 1;\n  visibility: visible;\n  transform: none;\n  transition-delay: 0s;\n}\n\n/* 拖动时不要过渡，否则跟手会\"追\" */\n.lmg-dock[data-dragging] {\n  transition: none;\n}\n\n/* ── 标题栏（拖动热区）── */\n.lmg-head {\n  display: flex;\n  align-items: center;\n  gap: 9px;\n  flex: 0 0 auto;\n  height: 46px;\n  padding: 0 8px 0 15px;\n  border-bottom: 1px solid rgb(255 255 255 / .09);\n  cursor: grab;\n  touch-action: none;\n  user-select: none;\n  -webkit-user-select: none;\n}\n\n.lmg-head:active {\n  cursor: grabbing;\n}\n\n.lmg-dot {\n  width: 6px;\n  height: 6px;\n  flex: 0 0 auto;\n  border-radius: 50%;\n  background: rgb(255 255 255 / .3);\n  transition: background .2s, box-shadow .2s;\n}\n\n.lmg-dot.on {\n  background: #34d399;\n  box-shadow: 0 0 10px -1px rgb(52 211 153 / .9);\n}\n\n.lmg-title {\n  font-size: 13px;\n  font-weight: 600;\n  letter-spacing: .02em;\n}\n\n.lmg-sp {\n  flex: 1 1 auto;\n}\n\n.lmg-x {\n  appearance: none;\n  display: inline-grid;\n  place-items: center;\n  width: 26px;\n  height: 26px;\n  padding: 0;\n  border: 0;\n  border-radius: 999px;\n  background: none;\n  color: var(--dsw-alias-label-tertiary, #9dabbe);\n  cursor: pointer;\n  transition: color .18s, background .18s;\n}\n\n.lmg-x:hover {\n  color: var(--dsw-alias-label-primary, #f3f7fd);\n  background: rgb(var(--lmg-touch-rgb, 255 255 255) / .14);\n}\n\n/* ── 内容区 ── */\n.lmg-body {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-height: 0;\n  padding: 14px 16px 16px;\n  overflow-y: auto;\n  overscroll-behavior: contain;\n}\n\n.lmg-body::-webkit-scrollbar {\n  width: 8px;\n}\n\n.lmg-body::-webkit-scrollbar-thumb {\n  border-radius: 999px;\n  background: rgb(var(--lmg-edge-rgb, 255 255 255) / .2);\n}\n\n/* 开关行 */\n.lmg-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  font-size: 12px;\n  color: var(--dsw-alias-label-secondary, #c7d2e1);\n}\n\n.lmg-btn {\n  appearance: none;\n  height: 28px;\n  padding: 0 16px;\n  border: 1px solid color-mix(in srgb, var(--lmg-a1) 55%, transparent);\n  border-radius: 999px;\n  background: linear-gradient(160deg,\n    color-mix(in srgb, var(--lmg-a1) 48%, transparent),\n    color-mix(in srgb, var(--lmg-a1) 26%, transparent));\n  color: #fff;\n  font: inherit;\n  font-size: 12px;\n  cursor: pointer;\n  transition: filter .18s, background .18s, border-color .18s;\n}\n\n.lmg-btn:hover {\n  filter: brightness(1.12);\n}\n\n.lmg-btn.off {\n  background: rgb(var(--lmg-touch-rgb, 255 255 255) / .1);\n  border-color: rgb(var(--lmg-edge-rgb, 255 255 255) / .2);\n  color: var(--dsw-alias-label-secondary, #c7d2e1);\n}\n\n/* 滑块 */\n.lmg-slider {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n}\n\n.lmg-slider > label {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 8px;\n  font-size: 11.5px;\n  color: var(--dsw-alias-label-tertiary, #9dabbe);\n}\n\n.lmg-slider > label > span:last-child,\n.lmg-slider > label > .v {\n  padding: 1px 7px;\n  border-radius: 999px;\n  background: rgb(var(--lmg-touch-rgb, 255 255 255) / .1);\n  font-variant-numeric: tabular-nums;\n  font-size: 10.5px;\n  color: var(--dsw-alias-label-primary, #f3f7fd);\n}\n\n.lmg-slider > input[type='range'] {\n  appearance: none;\n  -webkit-appearance: none;\n  width: 100%;\n  height: 18px;\n  margin: 0;\n  background: none;\n  cursor: pointer;\n}\n\n.lmg-slider > input[type='range']::-webkit-slider-runnable-track {\n  height: 4px;\n  border-radius: 999px;\n  /* 已滑过的部分用当前配色的强调色渐变，一眼能看出数值位置 */\n  background:\n    linear-gradient(90deg,\n      color-mix(in srgb, var(--lmg-a1) 92%, transparent) 0,\n      color-mix(in srgb, var(--lmg-a2) 92%, transparent) var(--fill, 50%),\n      transparent var(--fill, 50%)),\n    rgb(var(--lmg-edge-rgb, 255 255 255) / .22);\n}\n\n.lmg-slider > input[type='range']::-webkit-slider-thumb {\n  -webkit-appearance: none;\n  width: 13px;\n  height: 13px;\n  margin-top: -4.5px;\n  border-radius: 50%;\n  background: linear-gradient(180deg, #ffffff, #e6edf6);\n  box-shadow: 0 0 0 1px rgb(var(--lmg-edge-rgb, 255 255 255) / .55), 0 2px 6px rgb(0 0 0 / .35);\n  transition: transform .15s;\n}\n\n.lmg-slider > input[type='range']:hover::-webkit-slider-thumb {\n  transform: scale(1.12);\n}\n\n.lmg-slider > input[type='range']:focus-visible {\n  outline: 2px solid color-mix(in srgb, var(--lmg-a1) 70%, transparent);\n  outline-offset: 2px;\n  border-radius: 999px;\n}\n\n/* 配色 / 分组标题 */\n.lmg-lab {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  margin: 2px 0 -2px;\n  font-size: 10px;\n  font-weight: 600;\n  letter-spacing: .14em;\n  text-transform: uppercase;\n  color: color-mix(in srgb, var(--dsw-alias-label-tertiary, #9dabbe) 92%, transparent);\n}\n\n.lmg-lab::before {\n  content: '';\n  width: 4px;\n  height: 4px;\n  flex: 0 0 auto;\n  border-radius: 50%;\n  background: var(--lmg-a1);\n  box-shadow: 0 0 8px -1px var(--lmg-a1);\n}\n\n.lmg-lab::after {\n  content: '';\n  flex: 1 1 auto;\n  height: 1px;\n  background: linear-gradient(90deg,\n    rgb(var(--lmg-edge-rgb, 255 255 255) / .18), transparent);\n}\n\n.lmg-swatches {\n  display: grid;\n  grid-template-columns: repeat(5, 1fr);\n  gap: 7px;\n}\n\n.lmg-sw {\n  appearance: none;\n  height: 30px;\n  padding: 0;\n  border: 0;\n  border-radius: 10px;\n  cursor: pointer;\n  background:\n    linear-gradient(142deg, rgb(6 8 12) 0%, rgb(6 8 12) 30%, var(--sw1) 70%, var(--sw2) 100%);\n  box-shadow: inset 0 0 0 1px rgb(255 255 255 / .16);\n  transition: transform .2s cubic-bezier(.22, 1, .36, 1), box-shadow .2s;\n}\n\n.lmg-sw:hover {\n  transform: translateY(-2px) scale(1.04);\n}\n\n.lmg-sw.on {\n  box-shadow:\n    inset 0 0 0 1.5px rgb(255 255 255 / .95),\n    0 0 16px -6px var(--sw1);\n}\n\n.lmg-sw:focus-visible {\n  outline: 2px solid rgb(255 255 255 / .7);\n  outline-offset: 2px;\n}\n\n/* 底部说明 + 重置 */\n.lmg-foot {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex: 0 0 auto;\n  padding: 10px 16px 13px;\n  border-top: 1px solid rgb(255 255 255 / .08);\n  color: var(--dsw-alias-label-caption, #8b99ac);\n  font-size: 10.5px;\n  line-height: 1.5;\n}\n\n.lmg-foot .lmg-note {\n  flex: 1 1 auto;\n}\n\n.lmg-reset {\n  appearance: none;\n  flex: 0 0 auto;\n  height: 22px;\n  padding: 0 10px;\n  border: 1px solid rgb(var(--lmg-edge-rgb, 255 255 255) / .2);\n  border-radius: 999px;\n  background: rgb(var(--lmg-touch-rgb, 255 255 255) / .08);\n  color: var(--dsw-alias-label-secondary, #cfd9e7);\n  font: inherit;\n  font-size: 10.5px;\n  cursor: pointer;\n  transition: background .18s, color .18s;\n}\n\n.lmg-reset:hover {\n  background: rgb(var(--lmg-touch-rgb, 255 255 255) / .16);\n  color: var(--dsw-alias-label-primary, #f3f7fd);\n}\n\n/* 浅色主题提示（皮肤只在深色底上成立） */\n.lmg-hint {\n  padding: 8px 11px;\n  border-radius: 10px;\n  background: color-mix(in srgb, #f59e0b 16%, transparent);\n  border: 1px solid color-mix(in srgb, #f59e0b 34%, transparent);\n  color: #f6d9a4;\n  font-size: 11px;\n  line-height: 1.5;\n}\n\n/* ── 侧栏底部按钮 ── */\n.lmg-side {\n  appearance: none;\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  width: 100%;\n  box-sizing: border-box;\n  height: 30px;\n  padding: 0 12px;\n  border: 1px solid rgb(var(--lmg-edge-rgb, 255 255 255) / .2);\n  border-radius: 999px;\n  background: rgb(var(--lmg-touch-rgb, 255 255 255) / .12);\n  color: var(--dsw-alias-label-primary, #f3f7fd);\n  font-family: var(--dsw-font-family, system-ui, sans-serif);\n  font-size: 12px;\n  text-align: left;\n  cursor: pointer;\n  transition: background .2s, border-color .2s, color .2s, transform .22s cubic-bezier(.22, 1, .36, 1);\n}\n\n.lmg-side:hover {\n  background: rgb(var(--lmg-touch-rgb, 255 255 255) / .2);\n  border-color: color-mix(in srgb, var(--lmg-a1) 55%, transparent);\n  color: var(--dsw-alias-label-primary, #f3f7fd);\n  transform: translateY(-1px);\n}\n\n.lmg-side .sd {\n  width: 6px;\n  height: 6px;\n  flex: 0 0 auto;\n  border-radius: 50%;\n  background: rgb(255 255 255 / .32);\n  transition: background .2s, box-shadow .2s;\n}\n\n.lmg-side .sd.on {\n  background: #34d399;\n  box-shadow: 0 0 8px -1px rgb(52 211 153 / .9);\n}\n\n.lmg-side .lb {\n  flex: 1 1 auto;\n  min-width: 0;\n  overflow: hidden;\n  white-space: nowrap;\n  text-overflow: ellipsis;\n}\n\n/* ── 主题选择（单列：标题 + 一句说明，三个主题排下来正好）── */\n.lmg-skins {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 6px;\n}\n\n.lmg-skin {\n  appearance: none;\n  display: flex;\n  flex-direction: row;\n  align-items: baseline;\n  gap: 8px;\n  min-height: 32px;\n  padding: 7px 11px;\n  border: 1px solid rgb(var(--lmg-edge-rgb, 255 255 255) / .2);\n  border-radius: 11px;\n  background: rgb(var(--lmg-touch-rgb, 255 255 255) / .1);\n  color: var(--dsw-alias-label-primary, #f3f7fd);\n  font: inherit;\n  text-align: left;\n  cursor: pointer;\n  transition: background .18s, border-color .18s, transform .18s;\n}\n\n.lmg-skin:hover {\n  background: rgb(var(--lmg-touch-rgb, 255 255 255) / .17);\n  transform: translateY(-1px);\n}\n\n.lmg-skin.on {\n  border-color: color-mix(in srgb, var(--lmg-a1) 70%, transparent);\n  background: color-mix(in srgb, var(--lmg-a1) 18%, rgb(255 255 255 / .04));\n  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--lmg-a1) 30%, transparent);\n}\n\n.lmg-skin .t {\n  flex: 0 0 auto;\n  font-size: 12px;\n  font-weight: 600;\n  line-height: 1.35;\n}\n\n.lmg-skin .d {\n  flex: 1 1 auto;\n  min-width: 0;\n  overflow: hidden;\n  white-space: nowrap;\n  text-overflow: ellipsis;\n  font-size: 10.5px;\n  line-height: 1.4;\n  color: var(--dsw-alias-label-caption, #95a3b6);\n}\n\n/* ── 悬浮侧栏开关 ── */\n.lmg-toggle {\n  appearance: none;\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  height: 28px;\n  padding: 0 12px 0 8px;\n  border: 1px solid rgb(var(--lmg-edge-rgb, 255 255 255) / .2);\n  border-radius: 999px;\n  background: rgb(var(--lmg-touch-rgb, 255 255 255) / .1);\n  color: var(--dsw-alias-label-secondary, #cfd9e7);\n  font: inherit;\n  font-size: 12px;\n  cursor: pointer;\n  transition: background .18s, border-color .18s, color .18s;\n}\n\n.lmg-toggle:hover {\n  background: rgb(var(--lmg-touch-rgb, 255 255 255) / .16);\n  color: var(--dsw-alias-label-primary, #f3f7fd);\n}\n\n/* 轨道 + 圆点，做成真开关的样子 */\n.lmg-toggle .track {\n  position: relative;\n  width: 30px;\n  height: 16px;\n  flex: 0 0 auto;\n  border-radius: 999px;\n  background: rgb(var(--lmg-edge-rgb, 255 255 255) / .22);\n  transition: background .18s;\n}\n\n.lmg-toggle .track::after {\n  content: '';\n  position: absolute;\n  top: 3px;\n  left: 3px;\n  width: 10px;\n  height: 10px;\n  border-radius: 50%;\n  background: #ffffff;\n  transition: transform .18s cubic-bezier(.22, 1, .36, 1);\n}\n\n.lmg-toggle.on .track {\n  background: var(--lmg-a1);\n}\n\n.lmg-toggle.on .track::after {\n  transform: translateX(14px);\n}\n\n/* 内容高度不足时，面板收缩到可用高度 */\n@media (max-height: 640px) {\n  .lmg-dock {\n    max-height: calc(100vh - 36px);\n  }\n}\n\n/* ── 语言切换按钮 ── */\n.lmg-lang {\n  appearance: none;\n  height: 22px;\n  min-width: 30px;\n  padding: 0 8px;\n  border: 1px solid rgb(var(--lmg-edge-rgb, 255 255 255) / .22);\n  border-radius: 999px;\n  background: rgb(var(--lmg-touch-rgb, 255 255 255) / .1);\n  color: var(--dsw-alias-label-secondary, #cfd9e7);\n  font: inherit;\n  font-size: 10px;\n  font-weight: 600;\n  letter-spacing: .08em;\n  cursor: pointer;\n  transition: background .18s, color .18s, border-color .18s;\n}\n\n.lmg-lang:hover {\n  background: rgb(var(--lmg-touch-rgb, 255 255 255) / .18);\n  border-color: color-mix(in srgb, var(--lmg-a1) 55%, transparent);\n  color: var(--dsw-alias-label-primary, #f3f7fd);\n}\n\n/* ── 主开关行（皮肤启停）── */\n.lmg-row.strong {\n  padding: 9px 11px;\n  border-radius: 11px;\n  background: rgb(var(--lmg-touch-rgb, 255 255 255) / .07);\n  border: 1px solid rgb(var(--lmg-edge-rgb, 255 255 255) / .12);\n  font-weight: 600;\n  color: var(--dsw-alias-label-primary, #f3f7fd);\n}\n\n/* ── 主题卡：选中时左侧一条强调色条 ── */\n.lmg-skin {\n  position: relative;\n  overflow: hidden;\n  padding-left: 15px;\n}\n\n.lmg-skin::before {\n  content: '';\n  position: absolute;\n  left: 0;\n  top: 0;\n  bottom: 0;\n  width: 3px;\n  background: linear-gradient(180deg, var(--lmg-a1), var(--lmg-a2));\n  opacity: 0;\n  transition: opacity .18s;\n}\n\n.lmg-skin.on::before {\n  opacity: 1;\n}\n\n/* 面板标题旁的构建版本：一眼确认当前加载的是哪一次构建 */\n.lmg-ver {\n  margin-left: 6px;\n  font-size: 10px;\n  font-weight: 500;\n  letter-spacing: .02em;\n  opacity: .55;\n  user-select: text;\n}"
    const SKINS = {"dark":{"label":"深色玻璃","desc":"默认。半透深色磨砂，长时间看不累。","veil":0.42,"edge":"255 255 255","film":"255 255 255","touch":"255 255 255","vignette":"0 0 0","wall":1.3,"glow":1,"sat":1.06,"blur":0,"line":0.13,"grain":0,"invert":false,"alpha":{"vig":0.24,"film1":0.045,"film2":0.06,"film3":0.075,"hover":0.07,"active":0.11,"recess":0.5},"ink":{"1":"#ffffff","2":"#e6edf6","3":"#c6d0de","4":"#b4bfd0","5":"#93a0b2","onAccent":"#ffffff","onLight":"#0b0f16"},"labelEn":"Obsidian","descEn":"Default. Semi-translucent dark frost, easy on the eyes."},"clear":{"label":"纯透明","desc":"极低不透明度，壁纸辉光几乎直出；模糊度可调。","veil":0.3,"edge":"255 255 255","film":"255 255 255","touch":"255 255 255","vignette":"0 0 0","wall":1.32,"glow":1,"sat":1.02,"blur":0,"line":0.14,"grain":0,"invert":false,"alpha":{"vig":0.22,"film1":0.04,"film2":0.055,"film3":0.07,"hover":0.07,"active":0.11,"recess":0.46},"ink":{"1":"#ffffff","2":"#e9eff7","3":"#cbd5e3","4":"#bac5d4","5":"#9ba8b8","onAccent":"#ffffff","onLight":"#0b0f16"},"labelEn":"Clear","descEn":"Very low opacity; wallpaper glow shows through. Blur adjustable."},"liquid":{"label":"液态玻璃","desc":"高饱和 + 强调色外发光 + 壁纸缓慢流动。","veil":0.42,"edge":"255 255 255","film":"255 255 255","touch":"255 255 255","vignette":"0 0 0","wall":1.32,"glow":1.05,"sat":1.3,"blur":0,"line":0.16,"grain":0,"invert":false,"alpha":{"vig":0.26,"film1":0.05,"film2":0.065,"film3":0.085,"hover":0.09,"active":0.13,"recess":0.52},"ink":{"1":"#ffffff","2":"#e9eff8","3":"#cbd6e4","4":"#bac6d5","5":"#9ba9b9","onAccent":"#ffffff","onLight":"#0b0f16"},"labelEn":"Liquid","descEn":"High saturation with accent glow and a slow liquid wallpaper."}}
    // 配色 = 色相（强调色 + 玻璃基色 + 壁纸双色），主题 = 质感参数。
    // 两者分开，换配色时连底色一起换，不会出现"选了红色主题但底子还是蓝的"。
    const TONES = [{"n":"石墨","a1":"#4f8ff7","a2":"#8b5cf6","base":"12 16 24","bg1":"#070a10","bg2":"#0d121a","nEn":"Graphite"},{"n":"深空","a1":"#3b82f6","a2":"#22d3ee","base":"8 13 26","bg1":"#04070f","bg2":"#0a1322","nEn":"Deep Space"},{"n":"紫夜","a1":"#8b5cf6","a2":"#d946ef","base":"13 9 22","bg1":"#08050f","bg2":"#130b22","nEn":"Violet"},{"n":"墨绿","a1":"#10b981","a2":"#14b8a6","base":"7 14 12","bg1":"#040b09","bg2":"#091611","nEn":"Emerald"},{"n":"酒红","a1":"#f43f5e","a2":"#fb7185","base":"18 8 12","bg1":"#0d0507","bg2":"#1a0b0f","nEn":"Wine"},{"n":"琥珀","a1":"#f59e0b","a2":"#fb923c","base":"17 12 6","bg1":"#0b0905","bg2":"#181206","nEn":"Amber"},{"n":"青瓷","a1":"#14b8a6","a2":"#38bdf8","base":"7 15 17","bg1":"#040c0e","bg2":"#08171a","nEn":"Celadon"},{"n":"樱粉","a1":"#f472b6","a2":"#c084fc","base":"19 9 18","bg1":"#0f060d","bg2":"#1c0b18","nEn":"Sakura"},{"n":"橄榄","a1":"#84cc16","a2":"#eab308","base":"12 14 6","bg1":"#090b04","bg2":"#13190a","nEn":"Olive"},{"n":"靛蓝","a1":"#6366f1","a2":"#a855f7","base":"10 11 28","bg1":"#05060f","bg2":"#0b0c1e","nEn":"Indigo"}]

    const SKIN_ORDER = ['dark', 'clear', 'liquid']

    // v4：删掉白色玻璃主题后换 key，避免旧的 frost 配置残留导致开屏状态诡异
    const KEY = 'lm-glass.state.v4'

    function skinOf(name) {
      return SKINS[name] || SKINS.dark
    }

    function skinDefaults(name) {
      const s = skinOf(name)
      return { veil: s.veil, blur: s.blur, line: s.line, sat: s.sat, grain: s.grain }
    }

    const DEFAULTS = Object.assign({
      enabled: true,
      theme: 'dark',
      tone: 0,
      // 悬浮总开关：开 = 两片独立悬浮；关 = 一整块无缝玻璃
      floatAll: true,
      // 亮度 / 曝光 / 阴影 / 设置页不透明度，全部统一成 0-100 的百分比
      bright: 55,
      exposure: 30,
      shadow: 50,
      // 设置页不透明度 / 模糊 —— 独立于对话页那套数值
      pageAlpha: 30,
      // 输入框独立不透明度（0-100）。不与主题的 veil 挂钩，
      // 所以三个主题下拖这个滑块的效果完全一致。
      inputAlpha: 55,
      pos: null,
    }, skinDefaults('dark'))

    /**
     * 旧存档的量纲迁移：bright/exposure/pageAlpha 以前是 0.5-2.2 / 0-1，
     * 现在统一成 0-100。不迁移的话旧值「1」会被当成 1% —— 曝光系数 ≈ 0.02，
     * 玻璃基色直接被压成黑色，整套配色看起来"变灰、没有主题色"。
     */
    function legacyTo100(v, legacyMax) {
      const n = Number(v)
      if (!Number.isFinite(n)) return null
      return n <= legacyMax ? Math.round((n / legacyMax) * 100) : n
    }

    function clamp(v, lo, hi, dflt) {
      const n = Number(v)
      if (!Number.isFinite(n)) return dflt
      return Math.min(hi, Math.max(lo, n))
    }

    /** 把任意来源（localStorage / 磁盘 / 默认值）的对象规整成合法 state */
    function normalizeState(raw) {
      const s = Object.assign({}, DEFAULTS)
      if (!raw || typeof raw !== 'object') return s
      if (typeof raw.enabled === 'boolean') s.enabled = raw.enabled
      if (typeof raw.float === 'boolean') s.float = raw.float
      if (SKINS[raw.theme]) s.theme = raw.theme
      s.veil = clamp(raw.veil, 0.08, 0.95, DEFAULTS.veil)
      s.blur = clamp(raw.blur, 0, 60, DEFAULTS.blur)
      s.sat = clamp(raw.sat, 0, 2.5, DEFAULTS.sat)
      s.grain = clamp(raw.grain, 0, 0.1, DEFAULTS.grain)
      s.radius = clamp(raw.radius, 0, 64, 18)
      s.line = clamp(raw.line, 0, 0.5, DEFAULTS.line)
      if (typeof raw.floatAll === 'boolean') s.floatAll = raw.floatAll
      s.bright = clamp(
        legacyTo100(raw.bright, 2.2) === null ? DEFAULTS.bright : legacyTo100(raw.bright, 2.2),
        0, 100, DEFAULTS.bright)
      s.exposure = clamp(
        legacyTo100(raw.exposure, 2.2) === null ? DEFAULTS.exposure : legacyTo100(raw.exposure, 2.2),
        0, 100, DEFAULTS.exposure)
      s.shadow = clamp(raw.shadow, 0, 100, DEFAULTS.shadow)
      s.pageAlpha = clamp(
        legacyTo100(raw.pageAlpha, 1) === null ? DEFAULTS.pageAlpha : legacyTo100(raw.pageAlpha, 1),
        0, 100, DEFAULTS.pageAlpha)
      s.inputAlpha = clamp(
        legacyTo100(raw.inputAlpha, 1) === null ? DEFAULTS.inputAlpha : legacyTo100(raw.inputAlpha, 1),
        0, 100, DEFAULTS.inputAlpha)
      s.tone = Math.min(TONES.length - 1, Math.max(0, Math.round(Number(raw.tone) || 0)))
      if (raw.pos && typeof raw.pos === 'object'
        && Number.isFinite(raw.pos.x) && Number.isFinite(raw.pos.y)) {
        s.pos = { x: raw.pos.x, y: raw.pos.y }
      }
      return s
    }

    function load() {
      let raw = null
      try { raw = JSON.parse(localStorage.getItem(KEY) || 'null') } catch (e) { raw = null }
      return normalizeState(raw)
    }

    const STATE_API = '/lm-glass/api/state'

    /** 启动时把磁盘上的状态拉回来（localStorage 按 origin 隔离，重启换端口就没了） */
    function hydrateFromServer() {
      if (typeof fetch !== 'function' || typeof window === 'undefined') return
      try {
        fetch(STATE_API, { cache: 'no-store' })
          .then(function (res) { return res.ok ? res.json() : null })
          .then(function (json) {
            if (!json || !json.state || !Object.keys(json.state).length) return
            state = normalizeState(json.state)
            applyAll()
            emit()
          })
          .catch(function () { /* 宿主路由不可用：继续用 localStorage 那份 */ })
      } catch (e) { /* 忽略 */ }
    }

    let state = load()
    const listeners = new Set()

    function emit() {
      listeners.forEach(function (fn) { try { fn(state) } catch (e) { /* 单个订阅者出错不连累其他 */ } })
    }

    function persist() {
      // ① localStorage：即时兜底
      try { localStorage.setItem(KEY, JSON.stringify(state)) } catch (e) { /* 隐私模式忽略 */ }
      // ② 写回磁盘：重启换端口也能恢复
      if (typeof fetch !== 'function' || typeof window === 'undefined') return
      try {
        fetch(STATE_API, {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(state),
        }).catch(function () { /* 宿主路由不可用：localStorage 那份仍然有效 */ })
      } catch (e) { /* 忽略 */ }
    }

    // ── 深色守卫：皮肤只服务深色底 ─────────────────────────────────────────
    function isDark() {
      if (typeof document === 'undefined' || !document.body) return false
      return document.body.hasAttribute('data-ds-dark-theme')
    }

    function active() {
      return !!state.enabled && isDark()
    }

    // ── 结构发现：按 grid 列号认出 frame / sidebar / center，不猜 hash ─────
    // 找到后给它们打 data-lmg-* 标记，CSS 只认这些标记。
    // 找不到就返回 false，上层会退回"处处上色"（不白屏、不丢底）。
    function discover() {
      if (typeof document === 'undefined' || !document.documentElement) return false
      const root = document.getElementById('root') || document.body
      if (!root) return false

      let frame = null
      const tagged = document.querySelector('[data-lmg-frame]')
      if (tagged && tagged.isConnected) frame = tagged

      if (!frame) {
        const visit = function (el, depth) {
          if (depth > 5 || !el) return null
          if (el.children && el.children.length >= 2) {
            const cs = getComputedStyle(el)
            if (cs.display === 'grid' || cs.display === 'inline-grid') {
              // 不依赖 grid-column 计算值（宿主可能返回 auto），改看**实测尺寸**：
              // 至少两块又宽又高的子元素才可能是「侧栏 + 主面板」。
              let big = 0
              for (let i = 0; i < el.children.length; i++) {
                const r = el.children[i].getBoundingClientRect()
                if (r && r.width > 80 && r.height > 150) big++
              }
              if (big >= 2) return el
            }
          }
          if (!el.children) return null
          for (let i = 0; i < el.children.length; i++) {
            const found = visit(el.children[i], depth + 1)
            if (found) return found
          }
          return null
        }
        frame = visit(root, 0)
      }
      if (!frame) return false

      frame.setAttribute('data-lmg-frame', '1')

      const frameRect = frame.getBoundingClientRect()
      let sawSide = false
      let sawCenter = false

      // 按**几何位置**识别列，而不是读 grid-column-start：
      // 高且宽的子元素里，最靠左 = 侧栏，其次 = 主面板，
      // 矮而宽的那个 = 底部行（状态栏）。
      const tall = []
      for (let i = 0; i < frame.children.length; i++) {
        const child = frame.children[i]
        const rect = child.getBoundingClientRect ? child.getBoundingClientRect() : null
        if (!rect || !rect.width) continue
        if (rect.width >= frameRect.width * 0.5 && rect.height <= frameRect.height * 0.3) {
          child.setAttribute('data-lmg-bottom', '1')
          continue
        }
        if (rect.height > 100 && rect.width > 80) tall.push({ el: child, left: rect.left })
      }
      tall.sort(function (a, b) { return a.left - b.left })

      if (tall.length >= 1) {
        const side = tall[0].el
        side.setAttribute('data-lmg-sidebar', '1')
        sawSide = true
        if (side.firstElementChild) side.firstElementChild.setAttribute('data-lmg-sidebar-inner', '1')
      }
      if (tall.length >= 2) {
        const center = tall[1].el
        center.setAttribute('data-lmg-center', '1')
        sawCenter = true
        if (center.firstElementChild) {
          center.firstElementChild.setAttribute('data-lmg-main', '1')
          if (center.firstElementChild.firstElementChild) {
            center.firstElementChild.firstElementChild.setAttribute('data-lmg-conv', '1')
          }
        }
      }

      // 输入条座位：从 data-composer-card 往上找 sticky/absolute 的祖先
      const card = document.querySelector('[data-composer-card]')
      if (card) {
        let el = card.parentElement
        for (let i = 0; i < 4 && el; i++) {
          const pos = getComputedStyle(el).position
          if (pos === 'sticky' || pos === 'absolute') { el.setAttribute('data-lmg-seat', '1'); break }
          el = el.parentElement
        }
      }
      // 覆盖型页面：**只认宿主公开属性**，不做任何几何/role 批量识别。
      //
      //   [data-shortcut-modal="settings"][role="dialog"]  就是设置窗口本身
      //   （宿主用 width/height 控制它的尺寸，是居中的浮动窗，不是全屏遮罩）。
      //
      // 之前用 role="dialog" 全量 + 面积阈值去扫，命中了外层的全屏容器 →
      // 整个屏幕被盖了一层、出现好几块被染色的矩形。这里是唯一的精确锚点。
      const tagOverlayPages = function () {
        if (typeof document === 'undefined' || !document.querySelectorAll) return
        const mark = function (el) {
          if (!el || !el.setAttribute) return
          if (el.id === 'root') return
          if (el.classList && el.classList.contains('lmg-dock')) return
          // 硬保险：任何包含/等于主框架的元素都不许当覆盖页
          if (el.querySelector && el.querySelector('[data-lmg-frame]')) return
          if (el.hasAttribute && (el.hasAttribute('data-lmg-frame') ||
            el.hasAttribute('data-lmg-sidebar') || el.hasAttribute('data-lmg-center') ||
            el.hasAttribute('data-lmg-main') || el.hasAttribute('data-lmg-conv'))) return
          el.setAttribute('data-lmg-page', '1')
        }
        document.querySelectorAll('[data-shortcut-modal="settings"]').forEach(mark)
      }

      // 标题栏区域（窗口最上面一条）：宿主在那里画了不透明底（窗口控制按钮那一块），
      // 但它用的 token 不固定、类名又是 hash，所以按**位置**识别：
      // 任何顶边贴在最上面、且高度不大的元素 → data-lmg-notitle → 清掉自己的底。
      const tagTitlebar = function () {
        if (typeof window === 'undefined' || !document.body) return
        const strip = 64
        const markStrip = function (el) {
          if (!el || !el.getBoundingClientRect) return
          if (el.classList && el.classList.contains('lmg-dock')) return
          const r = el.getBoundingClientRect()
          if (!r.width || r.top > strip || r.height > strip + 8) return
          el.setAttribute('data-lmg-notitle', '1')
        }
        const scan = function (start, depth) {
          if (!start || !start.children) return
          let level = [start]
          for (let d = 0; d < depth; d++) {
            const next = []
            for (let i = 0; i < level.length; i++) {
              const node = level[i]
              if (!node || !node.children) continue
              for (let k = 0; k < node.children.length; k++) {
                markStrip(node.children[k])
                next.push(node.children[k])
              }
            }
            level = next
          }
        }
        scan(document.getElementById('root'), 3)
        for (let i = 0; i < document.body.children.length; i++) markStrip(document.body.children[i])
      }

      // 对话区里的「卡片」（工具调用卡、文件变更卡、代码块容器…）：
      // 它们都有自己的一层底，模糊加在 pre 上是看不见的 —— 必须给卡片本身加。
      // 这类卡片的类名是 hash，所以按结构识别：够大、且自己画了背景的容器。
      const tagCards = function () {
        const conv = document.querySelector('[data-lmg-conv]')
        if (!conv || !conv.children) return
        const isOpaque = function (el) {
          const bg = getComputedStyle(el).backgroundColor
          if (!bg || bg === 'transparent') return false
          const a = bg.startsWith('rgba') ? parseFloat((bg.split(',')[3] || '1')) : 1
          return a > 0.15
        }
        const walk = function (node, depth) {
          if (depth > 5 || !node || !node.children) return
          for (let i = 0; i < node.children.length; i++) {
            const child = node.children[i]
            const r = child.getBoundingClientRect ? child.getBoundingClientRect() : null
            if (r && r.width > 160 && r.height > 28 && isOpaque(child)) {
              child.setAttribute('data-lmg-card', '1')
            }
            walk(child, depth + 1)
          }
        }
        walk(conv, 0)
      }

      tagOverlayPages()
      tagTitlebar()
      tagCards()
      // 幂等：第二次发现时分支不会再进入，所以要从现有标记回读
      sawSide = sawSide || !!frame.querySelector('[data-lmg-sidebar]')
      sawCenter = sawCenter || !!frame.querySelector('[data-lmg-center]')
      // 必须**同时**认出侧栏和主面板才算成功：
      // 只有这样才敢把画布让给悬浮片（否则会变成整屏只剩壁纸、一点玻璃都没有）。
      return sawSide && sawCenter
    }

    /** 结构发现的安全壳：任何异常都退回"处处上色"，绝不留半截状态。 */
    function discoverSafe() {
      try {
        return discover()
      } catch (e) {
        return false
      }
    }

    function channels(rgbString) {
      const parts = String(rgbString).trim().split(/\s+/).map(Number)
      return [parts[0] || 0, parts[1] || 0, parts[2] || 0]
    }

    /** "#0a0f18" × factor → 提亮后的十六进制色（钳在 0-255） */
    function liftHex(hex, factor) {
      const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim())
      if (!m) return hex
      let s = m[1]
      if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2]
      const out = [0, 2, 4].map(function (i) {
        const c = Math.round(parseInt(s.slice(i, i + 2), 16) * factor)
        return Math.max(0, Math.min(255, c))
      })
      return '#' + out.map(function (c) { return c.toString(16).padStart(2, '0') }).join('')
    }

    /** 在 JS 里调饱和度（替代全屏 filter: saturate，避免窗口拖动掉帧） */
    function saturateHex(hex, sat) {
      if (Math.abs(sat - 1) < 0.001) return hex
      const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim())
      if (!m) return hex
      let s = m[1]
      if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2]
      const r = parseInt(s.slice(0, 2), 16) / 255
      const g = parseInt(s.slice(2, 4), 16) / 255
      const b = parseInt(s.slice(4, 6), 16) / 255
      const max = Math.max(r, g, b), min = Math.min(r, g, b)
      const l = (max + min) / 2
      const d = max - min
      let h = 0
      let S = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1))
      if (d !== 0) {
        if (max === r) h = ((g - b) / d) % 6
        else if (max === g) h = (b - r) / d + 2
        else h = (r - g) / d + 4
        h *= 60
        if (h < 0) h += 360
      }
      S = Math.max(0, Math.min(1, S * sat))
      const C = (1 - Math.abs(2 * l - 1)) * S
      const X = C * (1 - Math.abs((h / 60) % 2 - 1))
      const M = l - C / 2
      let rr = 0, gg = 0, bb = 0
      if (h < 60) { rr = C; gg = X }
      else if (h < 120) { rr = X; gg = C }
      else if (h < 180) { gg = C; bb = X }
      else if (h < 240) { gg = X; bb = C }
      else if (h < 300) { rr = X; bb = C }
      else { rr = C; bb = X }
      const to = function (v) {
        const n = Math.round((v + M) * 255)
        return Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0')
      }
      return '#' + to(rr) + to(gg) + to(bb)
    }

    let styleTag = null
    let uiTag = null
    let mo = null

    function ensureTags() {
      if (styleTag && styleTag.isConnected && uiTag && uiTag.isConnected) return
      if (typeof document === 'undefined' || !document.head) return
      if (!styleTag || !styleTag.isConnected) {
        document.querySelectorAll('style[data-lm-glass-style]').forEach(function (el) { el.remove() })
        styleTag = document.createElement('style')
        styleTag.setAttribute('data-lm-glass-style', '1')
        styleTag.textContent = THEME_CSS
        document.head.appendChild(styleTag)
      }
      if (!uiTag || !uiTag.isConnected) {
        document.querySelectorAll('style[data-lm-glass-ui]').forEach(function (el) { el.remove() })
        uiTag = document.createElement('style')
        uiTag.setAttribute('data-lm-glass-ui', '1')
        uiTag.textContent = PANEL_CSS
        document.head.appendChild(uiTag)
      }
    }

    // 变量写入缓存：拖动滑块时只有 1~2 个变量真正变化，
    // 无脑重写 40 个 setProperty 会让浏览器每帧重算整页样式 —— 那才是"滑块很卡"的根源。
    const varCache = Object.create(null)
    function setVar(root, name, value) {
      const v = String(value)
      if (varCache[name] === v) return
      varCache[name] = v
      root.style.setProperty(name, v)
    }

    // 拖动中的变量写入合并到下一帧：鼠标事件比屏幕刷新快，一帧多次写入纯属浪费。
    let varRaf = 0
    function applyVarsSoon() {
      if (varRaf) return
      varRaf = requestAnimationFrame(function () {
        varRaf = 0
        applyVars()
      })
    }
    function clearVarCache() { for (const k in varCache) delete varCache[k] }

    function applyVars() {
      const root = document.documentElement
      if (!root) return
      const skin = skinOf(state.theme)
      const tone = TONES[state.tone] || TONES[0]

      setVar(root, '--lmg-veil', String(state.veil))
      setVar(root, '--lmg-blur', state.blur + 'px')
      setVar(root, '--lmg-radius', state.radius + 'px')
      setVar(root, '--lmg-line', String(state.line))
      // 亮度 0-100 → 0.3-6.0 倍（壁纸基色很深，2-3 倍仍然偏暗）
      setVar(root, '--lmg-bright', '1')
      setVar(root, '--lmg-shadow', String(state.shadow / 100))
      setVar(root, '--lmg-sat', String(state.sat))
      setVar(root, '--lmg-grain', String(state.grain))
      setVar(root, '--lmg-page-alpha', String(state.pageAlpha / 100))
      setVar(root, '--lmg-input-alpha', String(state.inputAlpha / 100))

      // 悬浮总开关 → 两个属性（存在性选择器，关掉必须 removeAttribute）
      if (state.floatAll) { root.removeAttribute('data-lmg-nolfloat'); root.removeAttribute('data-lmg-norfloat') }
      else { root.setAttribute('data-lmg-nolfloat', '1'); root.setAttribute('data-lmg-norfloat', '1') }

      // 模糊为 0 时把 backdrop-filter 真的摘掉（不是留 blur(0px)，那仍会保留一层采样）
      if (state.blur > 0.5) root.removeAttribute('data-lmg-noblur')
      else root.setAttribute('data-lmg-noblur', '1')

      // 曝光 0-100 → 0-4 倍，乘进玻璃基色（100 = 4 倍，比旧版最亮还亮 80%）
      const exposureFactor = (state.exposure / 100) * 3.2
      const base = channels(tone.base).map(function (c) {
        return Math.max(0, Math.min(255, Math.round(c * exposureFactor)))
      })
      const baseRgb = base.join(' ')
      setVar(root, '--lmg-base-rgb', baseRgb)
      setVar(root, '--lmg-side-rgb', baseRgb)
      // 输入框专用的亮面：基色本身很暗，直接拿它做输入框底就是"死黑"。
      // 这里把它提亮并加一点白，得到一个明显更亮、但仍属于当前配色系的颜色。
      const inputRgb = base.map(function (c) { return Math.min(255, Math.round(c * 2.2 + 30)) }).join(' ')
      setVar(root, '--lmg-input-rgb', inputRgb)
      setVar(root, '--lmg-exposure', String(state.exposure))

      setVar(root, '--lmg-edge-rgb', skin.edge)
      setVar(root, '--lmg-film-rgb', skin.film)
      setVar(root, '--lmg-touch-rgb', skin.touch)
      setVar(root, '--lmg-vignette-rgb', skin.vignette)
      setVar(root, '--lmg-wall', String(skin.wall))
      setVar(root, '--lmg-glow', String(skin.glow))
      // 壁纸颜色在 JS 里直接算好亮度（乘以 bright），CSS 不再用 filter: brightness。
      // 全屏 filter 是全屏重绘，窗口拖动时会明显掉帧；预乘颜色反而是零成本。
      const wallFactor = 0.3 + (state.bright / 100) * 9
      setVar(root, '--lmg-bg1', saturateHex(liftHex(tone.bg1, wallFactor), state.sat))
      setVar(root, '--lmg-bg2', saturateHex(liftHex(tone.bg2, wallFactor), state.sat))
      setVar(root, '--lmg-bright', '1')
      setVar(root, '--lmg-a1', saturateHex(tone.a1, state.sat))
      setVar(root, '--lmg-a2', saturateHex(tone.a2, state.sat))

      // 各档 alpha 也由主题给：浅色主题需要更厚的面板膜、更淡的压暗
      const alpha = skin.alpha
      setVar(root, '--lmg-a-vig', String(alpha.vig))
      setVar(root, '--lmg-a-film1', String(alpha.film1))
      setVar(root, '--lmg-a-film2', String(alpha.film2))
      setVar(root, '--lmg-a-film3', String(alpha.film3))
      setVar(root, '--lmg-a-hover', String(alpha.hover))
      setVar(root, '--lmg-a-active', String(alpha.active))
      setVar(root, '--lmg-a-recess', String(alpha.recess))

      // 侧栏悬浮片与主面板同色（上面已写入），这里不再单独抬亮

      const ink = skin.ink
      setVar(root, '--lmg-ink-1', ink['1'])
      setVar(root, '--lmg-ink-2', ink['2'])
      setVar(root, '--lmg-ink-3', ink['3'])
      setVar(root, '--lmg-ink-4', ink['4'])
      setVar(root, '--lmg-ink-5', ink['5'])
      setVar(root, '--lmg-ink-onAccent', ink.onAccent)
      setVar(root, '--lmg-ink-onLight', ink.onLight)

      // 两片悬浮现在是**无条件**的（没有开关），所以这里不再写 data-lmg-float。

      if (state.theme === 'liquid') root.setAttribute('data-lmg-sheen', '1')
      else root.removeAttribute('data-lmg-sheen')
    }

    let offTimer = 0

    function applyAll(immediate) {
      if (typeof document === 'undefined' || !document.documentElement) return
      ensureTags()

      const root = document.documentElement
      if (!active()) {
        const doOff = function () {
          root.setAttribute('data-lmg-off', '1')
          root.removeAttribute('data-lm-glass')
          root.style.removeProperty('--lmg-canvas'); delete varCache['--lmg-canvas']
          root.removeAttribute('data-lmg-float')
          root.removeAttribute('data-lmg-sheen')
        }
        // 用户自己关掉开关：立即生效，不要等防抖
        if (immediate) {
          if (offTimer) { clearTimeout(offTimer); offTimer = 0 }
          doOff()
          return
        }
        // 宿主重渲染时 body 的 data-ds-dark-theme 会短暂消失。若此刻立刻摘皮肤，
        // 所有以 [data-lm-glass] 为前缀的规则（输入框/代码块模糊）会跟着闪没。
        // 所以延后 350ms 再确认：持续未激活才真正关闭。
        if (offTimer) return
        offTimer = setTimeout(function () {
          offTimer = 0
          if (active()) { applyAll(); return }
          doOff()
        }, 350)
        return
      }
      if (offTimer) { clearTimeout(offTimer); offTimer = 0 }
      root.removeAttribute('data-lmg-off')

      applyVars()

      const found = discoverSafe()
      // 找到 frame → 单层玻璃（其余容器透明）；找不到 → 退回"处处上色"
      if (found) setVar(root, '--lmg-canvas', 'transparent')
      else root.style.removeProperty('--lmg-canvas'); delete varCache['--lmg-canvas']

      root.setAttribute('data-lm-glass', state.theme)
    }

    let persistTimer = 0

    /**
     * 参数变更：**只写 CSS 变量**（便宜），持久化 + 面板重渲染合并成一次延后执行。
     * 之前每次拖动都跑 persist + applyAll（含一遍结构发现），就是"拖起来很卡"的来源。
     * 结构性变更（主题 / 开关）仍然立即生效。
     */
    function set(patch, live) {
      state = Object.assign({}, state, patch)
      const structural = !!(patch && ('theme' in patch || 'enabled' in patch))
      if (structural) {
        if (persistTimer) { clearTimeout(persistTimer); persistTimer = 0 }
        persist()
        applyAll(true)
        emit()
        return
      }
      // live = 正在拖动滑块：变量写入合并到下一帧（鼠标事件比帧率快），并跳过面板重渲染。
      // 受控滑块每帧重建 ~30 个控件才是拖动卡顿的主因；滑块拇指由浏览器自己跟手，
      // 不重渲染也不会"掉队"，松手时 onChange 走完整通道把数字刷正。
      if (live) {
        applyVarsSoon()
        if (persistTimer) clearTimeout(persistTimer)
        persistTimer = setTimeout(function () {
          persistTimer = 0
          persist()
        }, 320)
        return
      }
      applyVars()
      // 松手/键盘：完整重渲染面板
      emit()
      // 持久化仍然合并（localStorage 写盘是这里最慢的一步）
      if (persistTimer) clearTimeout(persistTimer)
      persistTimer = setTimeout(function () {
        persistTimer = 0
        persist()
      }, 200)
    }

    function setTheme(name) {
      if (!SKINS[name]) return
      set(Object.assign({ theme: name }, skinDefaults(name)))
    }

    function reset() {
      const keepPos = state.pos
      state = Object.assign({}, DEFAULTS, skinDefaults(DEFAULTS.theme), { pos: keepPos })
      persist()
      applyAll()
      emit()
    }

    // ── 面板显隐 ────────────────────────────────────────────────────────────
    let openState = false
    const openListeners = new Set()

    function setOpen(v) {
      openState = !!v
      openListeners.forEach(function (fn) { fn(openState) })
    }

    function useOpen() {
      const sub = React.useState(openState)
      React.useEffect(function () {
        const fn = function (x) { sub[1](x) }
        openListeners.add(fn)
        return function () { openListeners.delete(fn) }
      }, [])
      return [sub[0], setOpen]
    }

    function useStateSub() {
      const sub = React.useState(0)
      React.useEffect(function () {
        const fn = function () { sub[1](function (n) { return n + 1 }) }
        listeners.add(fn)
        return function () { listeners.delete(fn) }
      }, [])
    }

    // ── 拖动 ────────────────────────────────────────────────────────────────
    function useDrag(setPos) {
      const ref = React.useRef(null)
      React.useEffect(function () {
        const el = ref.current
        if (!el) return
        let dragging = false
        let id = 0
        let startX = 0
        let startY = 0
        let origin = null
        let raf = 0
        let next = null

        function flush() {
          raf = 0
          if (!next) return
          // 拖动过程中**只动这一个元素的 left/top**，绝不调 set()。
          // set() 会重写根元素上十几个 CSS 变量 → 整页样式重算，每帧做一次就是卡。
          el.style.left = next.x + 'px'
          el.style.top = next.y + 'px'
          el.style.right = 'auto'
          el.style.bottom = 'auto'
        }

        function onDown(ev) {
          if (ev.button !== 0) return
          const target = ev.target
          if (!target || !target.closest || !target.closest('.lmg-head')) return
          if (target.closest('button')) return
          const rect = el.getBoundingClientRect()
          origin = { x: rect.left, y: rect.top }
          startX = ev.clientX
          startY = ev.clientY
          dragging = true
          id = ev.pointerId
          el.setAttribute('data-dragging', '1')
          try { el.setPointerCapture(id) } catch (e) { /* 忽略 */ }
          ev.preventDefault()
        }

        function onMove(ev) {
          if (!dragging || ev.pointerId !== id || !origin) return
          const w = el.offsetWidth
          const x = Math.max(-(w - 72), Math.min(window.innerWidth - 72, origin.x + (ev.clientX - startX)))
          const y = Math.max(0, Math.min(window.innerHeight - 44, origin.y + (ev.clientY - startY)))
          next = { x: Math.round(x), y: Math.round(y) }
          if (!raf) raf = window.requestAnimationFrame(flush)
        }

        function endDrag(ev) {
          if (!dragging || ev.pointerId !== id) return
          dragging = false
          if (raf) { window.cancelAnimationFrame(raf); raf = 0 }
          if (next) { setPos(next); next = null }
          el.removeAttribute('data-dragging')
          try { el.releasePointerCapture(id) } catch (e) { /* 忽略 */ }
        }

        el.addEventListener('pointerdown', onDown)
        el.addEventListener('pointermove', onMove)
        el.addEventListener('pointerup', endDrag)
        el.addEventListener('pointercancel', endDrag)
        return function () {
          if (raf) window.cancelAnimationFrame(raf)
          el.removeEventListener('pointerdown', onDown)
          el.removeEventListener('pointermove', onMove)
          el.removeEventListener('pointerup', endDrag)
          el.removeEventListener('pointercancel', endDrag)
        }
      }, [])
      return ref
    }

    // ── 组件 ────────────────────────────────────────────────────────────────
    const I18N = {
      zh: {
        close: '收起', dockTitle: 'LM Glass 设置',
        on: '开', off: '关',
        enOn: '皮肤已启用', waitDark: '等待深色主题', offStock: '已关闭（原版界面）',
        turnOff: '关闭', turnOn: '启用',
        lightHint: '当前是浅色主题 —— LM Glass 只在深色主题下生效。到「设置 → 外观」切到深色即可。',
        secTheme: '主题', secLook: '质感', secLayout: '布局', secLight: '亮度', secPalette: '配色',
        float: '悬浮效果',
        veil: '玻璃厚度', sat: '颜色饱和', blur: '模糊', line: '描边', radius: '圆角',
        bright: '背景亮度', exposure: '曝光度', inputAlpha: '输入框不透明度', pageAlpha: '设置页不透明度',
        note: '拖动标题栏移动 · Esc 收起', reset: '恢复默认',
      },
    }

    function t(key) {
      return I18N.zh[key]
    }

    function Slider(props) {
      const pct = ((props.value - props.min) / (props.max - props.min)) * 100
      return h('div', { className: 'lmg-slider' },
        h('label', null,
          h('span', null, props.label),
          h('span', { className: 'v' }, props.text),
        ),
        h('input', {
          type: 'range',
          min: props.min, max: props.max, step: props.step,
          value: props.value,
          style: { '--fill': Math.max(0, Math.min(100, pct)) + '%' },
          'aria-label': props.label,
          // 拖动中：只走变量（live）通道，模糊实时变化但面板不重渲染 → 顺滑
          onInput: function (e) { props.onChange(Number(e.target.value), true) },
          // 松手 / 键盘：完整通道，面板数字与持久化一起刷新
          onChange: function (e) { props.onChange(Number(e.target.value)) },
        }),
      )
    }

    function Toggle(props) {
      return h('button', {
        className: 'lmg-toggle' + (props.on ? ' on' : ''),
        'aria-pressed': props.on ? 'true' : 'false',
        onClick: props.onClick,
      },
        h('span', { className: 'track' }),
        h('span', null, props.on ? t('on') : t('off')),
      )
    }

    function Panel(props) {
      const open = !!props.open
      const close = useOpen()[1]
      useStateSub()
      const dragRef = useDrag(function (p) { set({ pos: p }) })

      React.useEffect(function () {
        if (!open) return
        function onKey(ev) { if (ev.key === 'Escape') setOpen(false) }
        window.addEventListener('keydown', onKey)
        return function () { window.removeEventListener('keydown', onKey) }
      }, [open])

      const dark = isDark()
      const style = state.pos
        ? { left: state.pos.x + 'px', top: state.pos.y + 'px', right: 'auto', bottom: 'auto' }
        : undefined

      return h('div', {
        className: 'lmg-dock' + (open ? ' open' : ''),
        style: style,
        ref: dragRef,
        'aria-hidden': open ? undefined : 'true',
      },
        h('div', { className: 'lmg-head' },
          h('div', { className: 'lmg-dot' + (active() ? ' on' : '') }),
          h('div', { className: 'lmg-title' }, 'LM Glass'),
          h('span', { className: 'lmg-ver', title: '当前加载的构建版本' }, 'v' + VERSION),
          h('div', { className: 'lmg-sp' }),
          h('button', {
            className: 'lmg-x', title: t('close'), 'aria-label': t('close'),
            onClick: function () { close(false) },
          },
            h('svg', { viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' },
              h('path', { d: 'M4.5 4.5l7 7M11.5 4.5l-7 7' }),
            ),
          ),
        ),
        h('div', { className: 'lmg-body' },
          !dark && state.enabled
            ? h('div', { className: 'lmg-hint' }, t('lightHint'))
            : null,

          h('div', { className: 'lmg-row strong' },
            h('span', null, active() ? t('enOn') : (state.enabled ? t('waitDark') : t('offStock'))),
            h('button', {
              className: 'lmg-btn' + (state.enabled ? '' : ' off'),
              onClick: function () { set({ enabled: !state.enabled }) },
            }, state.enabled ? t('turnOff') : t('turnOn')),
          ),

          h('div', { className: 'lmg-lab' }, t('secTheme')),
          h('div', { className: 'lmg-skins' },
            SKIN_ORDER.map(function (name) {
              const skin = SKINS[name]
              return h('button', {
                key: name,
                className: 'lmg-skin' + (state.theme === name ? ' on' : ''),
                onClick: function () { setTheme(name) },
              },
                h('span', { className: 't' }, skin.label),
                h('span', { className: 'd' }, skin.desc),
              )
            }),
          ),

          h('div', { className: 'lmg-lab' }, t('secLook')),
          h(Slider, {
            label: t('veil'), text: Math.round(state.veil * 100) + '%',
            min: 0.08, max: 0.95, step: 0.01, value: state.veil,
            onChange: function (v, live) { set({ veil: v }, live) },
          }),
          h(Slider, {
            label: t('sat'), text: state.sat.toFixed(2),
            min: 0, max: 2.5, step: 0.02, value: state.sat,
            onChange: function (v, live) { set({ sat: v }, live) },
          }),
          h(Slider, {
            label: t('blur'), text: state.blur + ' px',
            min: 0, max: 60, step: 1, value: state.blur,
            onChange: function (v, live) { set({ blur: v }, live) },
          }),
          h(Slider, {
            label: t('line'), text: state.line.toFixed(2),
            min: 0, max: 0.5, step: 0.01, value: state.line,
            onChange: function (v, live) { set({ line: v }, live) },
          }),
          h(Slider, {
            label: t('radius'), text: state.radius + ' px',
            min: 0, max: 64, step: 1, value: state.radius,
            onChange: function (v, live) { set({ radius: v }, live) },
          }),

          h('div', { className: 'lmg-lab' }, t('secLayout')),
          h('div', { className: 'lmg-row' },
            h('span', null, t('float')),
            h(Toggle, {
              on: state.floatAll,
              onClick: function () { set({ floatAll: !state.floatAll }) },
            }),
          ),

          h('div', { className: 'lmg-lab' }, t('secLight')),
          h(Slider, {
            label: t('bright'), text: Math.round(state.bright) + '',
            min: 0, max: 100, step: 1, value: state.bright,
            onChange: function (v, live) { set({ bright: v }, live) },
          }),
          h(Slider, {
            label: t('exposure'), text: Math.round(state.exposure) + '',
            min: 0, max: 100, step: 1, value: state.exposure,
            onChange: function (v, live) { set({ exposure: v }, live) },
          }),
          h(Slider, {
            label: t('inputAlpha'), text: Math.round(state.inputAlpha) + '%',
            min: 0, max: 100, step: 1, value: state.inputAlpha,
            onChange: function (v, live) { set({ inputAlpha: v }, live) },
          }),
          h(Slider, {
            label: t('pageAlpha'), text: Math.round(state.pageAlpha) + '%',
            min: 0, max: 100, step: 1, value: state.pageAlpha,
            onChange: function (v, live) { set({ pageAlpha: v }, live) },
          }),

          h('div', { className: 'lmg-lab' }, t('secPalette')),
          h('div', { className: 'lmg-swatches' },
            TONES.map(function (tone, i) {
              return h('button', {
                key: tone.n,
                className: 'lmg-sw' + (state.tone === i ? ' on' : ''),
                style: { '--sw1': tone.a1, '--sw2': tone.a2 },
                title: tone.n,
                'aria-label': tone.n,
                onClick: function () { set({ tone: i }) },
              })
            }),
          ),
        ),
        h('div', { className: 'lmg-foot' },
          h('span', { className: 'lmg-note' }, t('note')),
          h('button', {
            className: 'lmg-reset',
            onClick: function () { reset() },
          }, t('reset')),
        ),
      )
    }

    function SideButton() {
      const open = useOpen()[1]
      useStateSub()
      return h('button', {
        className: 'lmg-side',
        title: 'LM Glass 设置',
        onClick: function () { open(true) },
      },
        h('div', { className: 'sd' + (active() ? ' on' : '') }),
        h('span', { className: 'lb' }, 'LM Glass'),
      )
    }

    // ── 生命周期 ────────────────────────────────────────────────────────────
    // 拖拽布局（侧栏宽度、窗口边缘）时把模糊降档：
    // 页面挂着 20 处 backdrop-filter，每次重排都要重算一遍，拖边缘会变成幻灯片。
    // 面板自身的交互（滑块/按钮）不算拖拽，不受影响。
    function armDragDegrade() {
      if (typeof document === 'undefined') return
      let timer = 0
      const root = document.documentElement
      const onDown = function (e) {
        const tgt = e.target
        if (tgt && tgt.closest && tgt.closest('.lmg-dock')) return
        if (timer) clearTimeout(timer)
        timer = setTimeout(function () {
          timer = 0
          root.setAttribute('data-lmg-dragging', '1')
        }, 70)
      }
      const onUp = function () {
        if (timer) { clearTimeout(timer); timer = 0 }
        root.removeAttribute('data-lmg-dragging')
      }
      document.addEventListener('mousedown', onDown, true)
      window.addEventListener('mouseup', onUp, true)
      window.addEventListener('blur', onUp, true)
    }

    function apply(ctx) {
      ctx.effect(function () {
        ensureTags()
        applyAll()
        // 先把 localStorage 那份应用上，再去磁盘取一次（磁盘是权威，重启后不会丢）
        hydrateFromServer()
        // 拖拽布局时模糊降档（侧栏宽度 / 窗口边缘）
        try {
          armDragDegrade()
        } catch { /* 降级失败不影响皮肤 */ }
        return function () {
          if (styleTag) { styleTag.remove(); styleTag = null }
          if (uiTag) { uiTag.remove(); uiTag = null }
          if (mo) { mo.disconnect(); mo = null }
          if (typeof document === 'undefined') return
          const root = document.documentElement
          const vars = ['--lmg-veil', '--lmg-blur', '--lmg-radius', '--lmg-line', '--lmg-bright',
            '--lmg-sat', '--lmg-grain', '--lmg-canvas', '--lmg-exposure',
            '--lmg-seam', '--lmg-gap', '--lmg-seam-shadow', '--lmg-shadow', '--lmg-page-alpha',
            '--lmg-input-rgb', '--lmg-input-alpha', '--lmg-page-blur', 'data-lmg-noblur',
            'data-lmg-nolfloat', 'data-lmg-norfloat',
            '--lmg-base-rgb', '--lmg-edge-rgb', '--lmg-side-rgb',
            '--lmg-film-rgb', '--lmg-touch-rgb', '--lmg-vignette-rgb',
            '--lmg-wall', '--lmg-glow', '--lmg-bg1', '--lmg-bg2', '--lmg-a1', '--lmg-a2',
            '--lmg-a-vig', '--lmg-a-film1', '--lmg-a-film2', '--lmg-a-film3',
            '--lmg-a-hover', '--lmg-a-active', '--lmg-a-recess',
            '--lmg-ink-1', '--lmg-ink-2', '--lmg-ink-3', '--lmg-ink-4', '--lmg-ink-5',
            '--lmg-ink-onAccent', '--lmg-ink-onLight']
          vars.forEach(function (k) { root.style.removeProperty(k) })
          root.removeAttribute('data-lm-glass')
          root.removeAttribute('data-lmg-float')
          root.removeAttribute('data-lmg-sheen')
          document.querySelectorAll('[data-lmg-frame],[data-lmg-sidebar],[data-lmg-sidebar-inner],'
            + '[data-lmg-center],[data-lmg-main],[data-lmg-conv],[data-lmg-seat],[data-lmg-page],'
            + '[data-lmg-bottom],[data-lmg-notitle],[data-lmg-card]')
            .forEach(function (el) {
              ['data-lmg-frame', 'data-lmg-sidebar', 'data-lmg-sidebar-inner', 'data-lmg-center',
                'data-lmg-main', 'data-lmg-conv', 'data-lmg-seat', 'data-lmg-page', 'data-lmg-bottom',
                'data-lmg-notitle', 'data-lmg-card']
                .forEach(function (k) { el.removeAttribute(k) })
            })
        }
      })

      // 主题在启动后才落到 body 上（也可能中途切换），盯着它同步开关
      ctx.effect(function () {
        function attach() {
          const target = document.body
          if (!target) return
          applyAll()
          if (mo) return
          mo = new MutationObserver(function () { applyAll() })
          mo.observe(target, { attributes: true, attributeFilter: ['data-ds-dark-theme'] })
        }
        if (document.body) attach()
        else document.addEventListener('DOMContentLoaded', attach, { once: true })
        return function () {
          document.removeEventListener('DOMContentLoaded', attach)
          if (mo) { mo.disconnect(); mo = null }
        }
      })

      // 结构发现补跑：首次渲染、浮层挂载/卸载、窗口缩放
      ctx.effect(function () {
        const timers = []
        const rerun = function () { if (active()) discover() }
        timers.push(window.setTimeout(rerun, 400))
        timers.push(window.setTimeout(rerun, 1600))
        window.addEventListener('resize', rerun)

        // 设置面板是"后来才挂到 #root 旁边"的：不盯着 childList 就永远标记不到它。
        let pending = 0
        let watch = null
        if (document.body) {
          watch = new MutationObserver(function () {
            if (!active() || pending) return
            pending = window.setTimeout(function () {
              pending = 0
              discover()
            }, 150)
          })
          watch.observe(document.body, { childList: true, subtree: false })
        }

        return function () {
          timers.forEach(function (t) { window.clearTimeout(t) })
          window.removeEventListener('resize', rerun)
          if (pending) { window.clearTimeout(pending); pending = 0 }
          if (watch) watch.disconnect()
        }
      })

      window.__LMGlass__ = {
        get state() { return Object.assign({}, state) },
        get applied() {
          return {
            dark: isDark(),
            active: active(),
            theme: state.theme,
            attr: document.documentElement.getAttribute('data-lm-glass'),
            singleLayer: document.documentElement.style.getPropertyValue('--lmg-canvas') === 'transparent',
            frame: !!document.querySelector('[data-lmg-frame]'),
            sidebar: !!document.querySelector('[data-lmg-sidebar]'),
            center: !!document.querySelector('[data-lmg-center]'),
            seat: !!document.querySelector('[data-lmg-seat]'),
            theme_css: !!document.querySelector('style[data-lm-glass-style]'),
            panel_css: !!document.querySelector('style[data-lm-glass-ui]'),
          }
        },
        reset: reset,
        set: set,
        setTheme: setTheme,
        discover: discover,
        reapply: applyAll,
        open: function () { setOpen(true) },
        close: function () { setOpen(false) },
      }

      ctx.slots.inject('shell.overlay', function () {
        return ctx.slots.register(
          { name: 'shell.overlay', id: 'lm-glass-console', order: 70 },
          function () {
            const shown = useOpen()[0]
            return h(Panel, { open: shown })
          },
        )
      })

      ctx.slots.inject('sidebar.footer.action', function () {
        return ctx.slots.register(
          { name: 'sidebar.footer.action', id: 'lm-glass-toggle', order: 70, label: 'LM Glass' },
          function () { return h(SideButton) },
        )
      })

      return function () { /* effect 已负责清理 */ }
    }

    exports.name = 'LM-Glass'
    exports.apply = apply
    exports.inject = ['slots']
    return module.exports
  },
})
