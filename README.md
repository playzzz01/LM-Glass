<div align="center">

# 💎 LM Glass

### DeepSeek Harness 玻璃拟态皮肤插件

**为 DeepSeek Harness 换上一整套玻璃拟态界面**<br>
单层玻璃 · 三套主题 × 十套配色 · 液态波纹壁纸 · 两片独立悬浮 · 全参数可调

[![GitHub](https://img.shields.io/badge/GitHub-playzzz01%2FLM--Glass-181717?logo=github)](https://github.com/playzzz01/LM-Glass)
[![Version](https://img.shields.io/badge/version-1.9.0-blue)](https://github.com/playzzz01/LM-Glass/releases)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![DSH plugin](https://img.shields.io/badge/dsh-plugin-green)](https://github.com/topics/dsh-plugin)

**中文** · [English](README.en.md)

[快速开始](#安装) · [配色预览](#配色预览) · [主题](#三套主题) · [设置项](#设置项一览) · [实现原理](#它是怎么工作的)

</div>

不用改宿主任何代码：侧栏底部「LM Glass」按钮打开设置面板，所有调整即时生效并记住；
关掉开关就完全回到原版界面，零残留。

- **一层玻璃**：全界面共用同一层玻璃，不是每块面板各画一层（叠加会让对话区越叠越暗）
- **主题 × 配色正交**：主题只管质感，配色只管色相，30 种组合随你搭
- **性能优先**：零全屏滤镜、动画只走 transform、模糊默认为 0

---

## 界面预览

侧栏底部按钮打开设置面板：

<div align="center">
  <img src="docs/ui-panel.jpg" width="720">
</div>

## 配色预览

同一套皮肤、同一块玻璃，换配色只换色相（基底色、壁纸双色、强调色一起换）：

| | | |
|---|---|---|
| <img src="docs/palette-violet.jpg" width="240"> | <img src="docs/palette-magenta.jpg" width="240"> | <img src="docs/palette-wine.jpg" width="240"> |
| **紫夜** | **樱粉** | **酒红** |
| <img src="docs/palette-deepblue.jpg" width="240"> | <img src="docs/palette-amber.jpg" width="240"> | <img src="docs/palette-emerald.jpg" width="240"> |
| **深空** | **琥珀** | **墨绿** |

共 10 套：石墨 · 深空 · 紫夜 · 墨绿 · 酒红 · 琥珀 · 青瓷 · 樱粉 · 橄榄 · 靛蓝。

## 三套主题

| 主题 | 是什么 |
|---|---|
| **深色玻璃** | 默认。半透明深色磨砂，长时间看不累 |
| **纯透明** | 极低不透明度，壁纸辉光几乎直出，模糊度可调 |
| **液态玻璃** | 高饱和 + 强调色外发光 + 壁纸缓慢流动 |

主题只改**质感**（不透明度、模糊、饱和度、发光），配色只改**色相**。

---

## 安装

前置：DeepSeek Harness，并且外观必须是**深色**（`设置 → 外观 → 深色`）。
浅色下插件会主动不生效，而不是半生不效。

```powershell
git clone https://github.com/playzzz01/LM-Glass.git
cd LM-Glass
node build.mjs            # 把 CSS / 配色内联进 lib/client.js
powershell -File install.ps1
```

`install.ps1` 以 `link:` 方式注册进 profile（默认 `~/.dsh/profiles/desktop`，
也认 `DSH_PROFILE_DIR`）。因为是链接安装，之后改代码只要 `node build.mjs` + 刷新页面（`Ctrl+R`），
不用重新安装。

卸载：`powershell -File uninstall.ps1`

## 设置项一览

| 控件 | 范围 | 作用 |
|---|---|---|
| 皮肤启用 | 开/关 | 关 = 原版界面，不留残留 |
| 主题 | 3 套 | 质感预设 |
| 配色 | 10 套 | 色相预设（基底 + 壁纸双色 + 强调色） |
| **悬浮效果** | 开/关 | 开 = 两片独立悬浮（12px 缝）；关 = 一整块无缝玻璃 |
| 玻璃厚度 | 8–95% | 唯一一层玻璃的不透明度 |
| 颜色饱和 | 0–2.5 | 壁纸色与强调色的饱和度（JS 算，不用全屏滤镜） |
| 模糊 | 0–60 px | 输入框 / 代码块的磨砂（0 = 零合成开销） |
| 描边 | 0–0.50 | 边缘线强度 |
| 圆角 | 0–64 px | 面板圆角 |
| 背景亮度 | 0–100 | 预乘进壁纸色（最高 9.3 倍） |
| 曝光度 | 0–100 | 预乘进玻璃基色（最高 3.2 倍） |
| 输入框不透明度 | 0–100% | 输入条透明度，与主题解耦 |
| 设置页不透明度 | 0–100% | DSH 设置窗口透明度 |

---

## 它是怎么工作的

**① 只覆盖宿主的语义 token，不碰 CSS Modules 的 hash 类名。**
同一个会话页就有 6 个不同的 `_root` hash，按类名打洞必然出现「一块透一块实」，
宿主一升级就全失效。

**② 全应用只允许一层玻璃。**
`--dsw-alias-bg-base` 置为 `transparent`，玻璃只由最外层 frame 画，其余容器全部复位为透明。
否则三层嵌套 `bg-base` 会相乘（0.42³ ≈ 0.81），对话区永远比标题栏暗一档。

**③ 结构锚点靠运行时实测几何。**
frame / 侧栏 / 主面板 / 底部行通过尺寸与位置识别（最左、最宽、最矮），打上 `data-lmg-*` 标记。
不依赖宿主类名、也不读 `grid-column-start` 这类计算值。

**④ 零全屏滤镜。**
壁纸亮度与饱和度在 JS 里预乘进颜色值；液态波纹动画只改 `transform`，走合成层不重绘。

## 开发 / 自检

```powershell
node build.mjs               # 构建 lib/client.js（括号配平 + 字段校验 + node --check）
node tools/selftest.mjs      # 36 项离线 DOM 断言
node tools/discover-test.mjs # 8 项结构发现断言
node tools/contrast.mjs      # WCAG 对比度扫描：3 主题 × 10 配色
```

`lib/client.js` 是构建产物 —— 改 `src/`，然后重新构建。

## 目录结构

```
src/client.js    面板 + 运行时（占位符注入 CSS/JSON）
src/theme.css    token 映射 + 结构规则
src/panel.css    设置面板 + 侧栏按钮
src/skins.json   3 套主题（质感）
src/tones.json   10 套配色（色相）
tools/           selftest / 结构发现测试 / 对比度扫描
build.mjs        构建 + 校验
```

## 推荐搭配

**[`dsh-token-usage-dsh220`](https://github.com/playzzz01/dsh-token-usage-dsh220)**（社区 0.2.2 移植版，原作者 [hashdiana](https://github.com/hashdiana/dsh-token-usage)）——
会话 Token 用量条：上下文占用、输入/输出/缓存分解、吞吐与首字延迟。

<div align="center">
  <img src="docs/ui-token-usage.jpg" width="720">
</div>

它自带一套透明度 / 模糊调节变量。LM Glass 已经把它桥接到皮肤自己的基色与模糊上
（`--dsh-token-usage-surface / -opacity / -blur`），所以切换配色时那条用量条会跟着换色，
不会再是一块固定的灰底；模糊也统一由面板的「模糊」滑块控制。

## 已知限制

- 只在**深色**外观下生效（浅色会自动跳过，不半生不效）
- Electron 窗口本身不透明，所以「纯透明」透出的是插件自己的壁纸，不是系统桌面
- 模糊是真实 `backdrop-filter`，拉到很大时会增加合成开销（默认 0 即无开销）

## License

MIT — 见 [LICENSE](LICENSE)。
