# LM Glass

[![GitHub](https://img.shields.io/badge/GitHub-playzzz01%2FLM--Glass-181717?logo=github)](https://github.com/playzzz01/LM-Glass)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![DSH plugin](https://img.shields.io/badge/dsh-plugin-green)](https://github.com/topics/dsh-plugin)

DeepSeek Harness 的**玻璃拟态皮肤**。三套主题 × 十套配色、液态波纹壁纸、两片独立悬浮、全参数可调。

- 侧栏底部「LM Glass」按钮 → 设置面板（可拖动、Esc 收起）
- **面板支持中英文切换**（标题栏右上角 `EN` / `中` 按钮）
- 所有调整**即时生效**并记住
- 关闭开关 = 完全回到原版界面，零残留

当前版本 **1.9.0**。

## 配色预览 / Palettes

同一套皮肤、同一块玻璃，换配色只换色相（基底色、壁纸双色、强调色一起换）：

| | | |
|---|---|---|
| ![紫夜](docs/palette-violet.jpg) | ![樱粉](docs/palette-magenta.jpg) | ![酒红](docs/palette-wine.jpg) |
| **紫夜 Violet** | **樱粉 Sakura** | **酒红 Wine** |
| ![深空](docs/palette-deepblue.jpg) | ![琥珀](docs/palette-amber.jpg) | — |
| **深空 Deep Space** | **琥珀 Amber** | 共 10 套：石墨 / 深空 / 紫夜 / 墨绿 / 酒红 / 琥珀 / 青瓷 / 樱粉 / 橄榄 / 靛蓝 |

## English

A glassmorphism skin for DeepSeek Harness: three themes × ten palettes, a slowly drifting
liquid-wave wallpaper, two independently floating panes, and every visual parameter
adjustable from an in-app panel (bilingual: 中文 / English).

- Open the panel from the **LM Glass** button at the bottom of the sidebar
- Toggle the language with the `EN` / `中` pill in the panel header
- All changes apply instantly and persist; turning the skin off restores the stock UI with zero residue

## 安装（中文）

```powershell
git clone https://github.com/playzzz01/LM-Glass.git
cd LM-Glass
node build.mjs            # 生成 lib/client.js
powershell -File install.ps1
```

安装脚本会把插件以 `link:` 方式注册进 profile（`~/.dsh/profiles/desktop`），
之后改代码只需 `node build.mjs` + 刷新页面（Ctrl+R），不必重新安装。

卸载：`powershell -File uninstall.ps1`

---

## 一、它怎么工作的（为什么之前必然翻车）

前 8 版都栽在同一件事上：**按 CSS Modules 的 hash 类名逐个打洞**。DSH 的界面里
同一个会话页就有 6 个不同 hash 的 `_root`（`2STzOG_root`、`an3WzG_root`、`WOwLGG_root`…），
所以旧写法必然出现「一块透一块实」的拼块，而且宿主一升级 hash 就全失效。

v10 的三条铁律：

**① 只改宿主自己的语义 token。** 宿主有 450 个 `--dsw-*` 变量，组件全部从这一层取色。
改这一层 = 对话区/侧栏/设置页/插件页/轨迹页一次全改，也不会拼块。

**② 整个应用只允许「一层」玻璃。**
这是"调厚度就割裂"的真正原因：宿主设计前提是底色不透明，所以同一层 token 会被嵌套反复上色——

```
.frame            background: bg-base   (0.42)
└ .centerCol      background: bg-base   (0.42)   ← 只有 Windows 标题栏存在时才有
  └ ConversationRoot.root  background: bg-base  (0.42)
```

三层叠起来有效不透明度 ≈ 0.81，于是**对话区比顶栏、侧栏都暗**；
而顶栏走的是另一个 token（`--dsw-specific-sidebar-fill`），所以怎么调都对不齐。

v10 的解法：把 `--dsw-alias-bg-base` 统一置为透明，**只由最外层 frame 画那一层玻璃**：

```css
--dsw-alias-bg-base: var(--lmg-canvas, …);        /* 找到 frame 时 = transparent */
[data-lmg-frame] { background: var(--lmg-grain-layer), rgb(base / var(--lmg-veil)) !important; }
```

调「玻璃厚度」只改 `--lmg-veil` 一个数 → **全局永远一致，这是构造性保证，不是调出来的**。

**③ 颜色必须能"反极性"。**
v9 的白色玻璃整屏发灰，根因是两处写死：壁纸四角压暗写死 `rgb(0 0 0 / .30)`（浅底上直接糊成灰），
所有"白膜"写死白色（浅底上等于没画，**悬停也看不出来**）。v10 把三族颜色和它们的 alpha
全部交给 [`src/skins.json`](src/skins.json) + JS 单点写入：

| 族 | 深色主题 | 白色玻璃 | 用途 |
|---|---|---|---|
| `film` | 白 | 白（更厚） | 卡片/气泡/面板的抬起面 |
| `touch` | 白 | **深** | 悬停/按下（否则看不见） |
| `vignette` | 黑 | **深、极淡** | 壁纸四角收口 + 代码块下沉面 |

**④ 容器锚点靠运行时「几何识别」，不猜 hash、也不读 grid 属性。**
在外框里找「又宽又高」的子元素：**最靠左 = 侧栏**、**其次 = 主面板**、
**矮而宽 = 底部行（状态栏）**，给它们打上 `data-lmg-frame` / `data-lmg-sidebar` /
`data-lmg-center` / `data-lmg-bottom`，CSS 只认这些标记。

> 之前是按 `grid-column-start` 的数值识别列 —— 宿主那边这个计算值一旦返回
> `auto`，整条链静默失效：标记没打上 → 所有几何规则不命中 → 滑块和开关
> 「完全没有效果」。这是这个插件最容易复发的一类 bug，已换成实测几何。

面板顶部有一行 **`结构：外框 ✓ · 侧栏 ✓ · 主面板 ✓`**，三个都 ✓ 才说明
几何规则全部生效。出现 ✗ 就是识别链断了，那是唯一需要再看一遍的地方。

壁纸用 `body::before` 铺 —— **不往 body 插 div**（宿主文档禁止往 body 挂第二棵树）。
磨砂颗粒铺在**玻璃片上**（不是壁纸上），所以是"雾面"而不是"脏"。

---

## 二、三套主题 × 六套配色 × 全套可调

| 主题 | 不透明度 | 观感 |
|---|---|---|
| 深色玻璃 | 42% | 默认。半透深色磨砂 |
| 纯透明 | 30% | 壁纸辉光几乎直出 |
| 液态玻璃 | 42% | 高饱和 + 强调色外发光 + 壁纸缓慢流动 |

**「配色」负责色相，「主题」负责质感** —— 两套数据分开放：

- 配色 [`tones.json`](src/tones.json)：强调色 `a1/a2` **+ 玻璃基色 `base` + 壁纸双色 `bg1/bg2`**
  → 选"酒红"时连玻璃底色和壁纸一起变红，不会出现"中间还是蓝的"
- 主题 [`skins.json`](src/skins.json)：`veil / line / blur / sat / grain / wall / glow / alpha 七档 / ink 五档`

**所有表面透明度都派生自同一个 `--lmg-veil`**（没有任何写死的 alpha）：

| 表面 | 系数 | veil=42% 时 |
|---|---|---|
| 画布 / 悬浮片 | `veil` | 42% |
| 卡片 / 设置卡 | `veil + .2` | 62% |
| 输入条 | `veil × 1.9` | 80% |
| 代码块 | `veil × 2.1`（≥ .6） | 88% |
| 菜单 / 浮层 | `veil × 2.1`（≥ .5） | 88% |
| 覆盖页（设置/插件页） | `veil × 1.75`（≥ .62） | 73% |

拖「玻璃厚度」= 这一整套一起动。**覆盖页要单独更实**，因为它是浮在对话之上的
全屏浮层，底子太薄会把下面的对话透上来（这就是"设置页还是透"的原因）。

其余可调：磨砂度（玻璃片上的细颗粒）/ 颜色饱和 / 模糊 / 描边 / 圆角 /
**背景亮度（壁纸）** / **曝光度（玻璃基色）**。两个亮度分开：一个管壁纸、一个管玻璃。

**滑块范围全部放开**（都是使用者自己调，不再由我预设"合理区间"）：

| 参数 | 范围 |
|---|---|
| 玻璃厚度 | 8% – 95% |
| 磨砂度 | 0 – 0.10 |
| 颜色饱和 | 0 – 2.5 |
| 模糊 | 0 – 60 px |
| 描边 | 0 – 0.50 |
| 圆角 | 0 – 40 px |
| 背景亮度 | 0.5 – 2.2 |
| 曝光度 | 0.5 – 2.2 |

**真正的模糊**（`backdrop-filter`）用在三处：输入条、代码块（`pre`）、覆盖型页面。
其余表面只做半透明 —— 给每张卡片都加模糊在 Chromium 里会明显掉帧。

### 悬浮栏的分离模型

两片**基色完全相同**（不同就会在边界上显出一条亮度突变线——反复出现的"竖条"），
靠三样东西制造"独立窗口"感：

```
缝 6px（侧栏右 3 + 主面板左 3）
四角圆角（不是只圆外角）
很轻的外投影（0 12px 28px -20px / 45% 黑），只负责让片"浮起来"
```

缝是**固定几何**，与透明度无关 —— 所以厚度调到很低时，独立性也不会消失。
侧栏内容左右留白 8 → 14px（`--dsh-sidebar-inline-padding` 挂在结构标记上，
因为 SidebarRoot 把它声明在自己身上）。

**踩过的三个坑**（悬浮片阴影里都不能出现）：
`0 0 0 .5px` 描边环（两片并排 = 两条平行竖线）、
1px inset 高光（= 一条横条）、
左右方向的重投影（两片在 6px 缝里各投一半，叠成压死内容的黑边）。


---

## 三、修掉的反馈问题

| 你反馈的现象 | 根因 | 改法 |
|---|---|---|
| 主对话区偏暗、透明度偏低 | 三个嵌套容器各叠一层 `bg-base`（≈0.81） | 单层玻璃，只由 frame 上色；默认 42% |
| 调玻璃厚度后，对话区 / 左侧栏 / 顶部状态栏颜色不一致 | 顶栏 `sidebar-fill` 与对话区 `bg-base` 是两个不同旋钮 | `sidebar-fill` 恒等于画布层，同一 alpha |
| 图6 顶栏压过 logo 有割裂感 | 同上，两条色带拼接 | 同上，单层后自然消失 |
| 开关发白 | `_switch` ON 态轨道 = `--dsw-alias-brand-primary`（深色主题是**近白色**） | `brand-primary` 改为强调色，白圆点 + 蓝轨道 |
| 按钮发白 | `_primary_` 按钮 = `button-primary-fill` = 同样的近白色 | 同上，按钮改强调色 + 白字 |
| 按钮太透明（图1） | 次级按钮底色只有 5% 白膜 | 提到 `line × 0.5~0.9` + 描边 |
| 左侧栏要悬浮 | 无 | 结构发现 + 悬浮模式：侧栏/主面板各自成片，**同 alpha 只抬亮基色** |
| 白色玻璃整屏发灰、主色调没换 | 两处写死：壁纸压暗是黑的、面板膜恒白；浅底上糊成灰 | 反极性：`vignette`/`touch` 换深色且 alpha 极小，`film` alpha 加密 |
| 悬停效果看不出来 | `interactive-bg-hover` 用白膜 | 改用 `touch` 族（浅色主题下自动变深膜） |
| 面板切白色玻璃后仍是深色 | `.lmg-dock` 底色写死 `rgb(18 23 32/.74)` | 改用 `rgb(var(--lmg-base-rgb) / .84)`，跟主题走 |
| 悬浮侧栏左右留白不相等 | `margin: 8px 0 8px 8px`（右 0） | 侧栏四周 8、主面板左 0 右 8 → 外侧 8/片间 8/内侧 8 全对称 |
| 图7 那个全高竖条"删掉" | 滚动条滑块被我设成 14% 白（5px 圆头、`scrollbar-gutter: stable` 会占位） | 静止 3%（肉眼不可见）、悬停 30% |
| 底部插件按钮太透 | 底膜只有 4% | `.lmg-side` 提到 `touch` 12% + 描边 20% |
| 所有主题都要能调透明度/饱和/磨砂 | 只有厚度和模糊 | 新增「磨砂度」（玻璃片上的颗粒）与「颜色饱和」，三主题各自默认 |
| 图7 竖条 + 底部横条"全部删除" | **两个来源**：①滚动条（5px 圆头，`scrollbar-gutter: stable` 占位）②悬浮片阴影里的 `0 0 0 .5px` 描边环——两颗片各画一圈环并排 = 两条平行竖线，底部同理成一条横线 | `--dsh-scrollbar-width: 0`（彻底不渲染）+ 悬浮片去掉 border、去掉中缝、阴影改纯投影（无环） |
| 代码块预览 / 设置页 / 输入条"不同步" | v10 把 alpha 写死：代码块 0.5、设置卡是看不见的白膜、输入条 0.78 | 全部改成 veil 派生：代码块 ×1.9、设置卡 +.12、输入条 ×1.8、菜单 ×2.0 |
| 磨砂度调高后一堆点状物 | 颗粒是 3px 网格 + 0.8px 半径，太粗 | 2px 网格 + 0.5px 半径，上限 0.05、默认 0.018（只看到雾，看不到点） |
| 图4 侧栏内容顶到边 | `--dsh-sidebar-inline-padding` 被 SidebarRoot 声明在自己身上，body 级覆盖不到 | 改挂到结构发现标记 `[data-lmg-sidebar-inner]`，8 → 12 |
| 白色玻璃主题 | 反极性代价大、残留仍脏 | 按要求整主题删除（现 3 套，测试里锁死不许回来） |

---

## 四、自检（改完必跑）

```powershell
node build.mjs               # 构建 + 花括号配平 + 主题字段校验 + node --check
node tools/selftest.mjs      # 离线跑工厂/apply/主题切换/开关/卸载（15 项）
node tools/discover-test.mjs # 结构发现（7 项）
node tools/contrast.mjs      # 四套主题 × 5 档文字的 WCAG 对比度
```

`contrast.mjs` 会把"壁纸最亮/最暗 + veil"合成真实底色再算对比度：
深色玻璃 12.3/9.3/6.4/5.2/3.8，纯透明 12.0+/9.5/6.8/5.6/4.4，白色玻璃 13.2/9.1/6.1/5.2/3.9，
液态玻璃 12.8/10.0/7.2/5.9/4.6 —— 全部达标。改亮壁纸或降 veil 之前先跑它。

---

## 五、验收 / 排查

装好后**刷新页面**（Ctrl+R）；客户端 bundle 要重新组合进启动清单。

控制台：

```js
__LMGlass__.applied
// { dark, active, theme, attr, singleLayer, frame, sidebar, center, seat, theme_css, panel_css }
```

- `singleLayer: false` → 结构发现没成功（会退回旧式逐层上色，此时最容易看到割裂）
- `frame/sidebar/center/seat` → 这四项应当全为 `true`
- `dark: false` → 当前是浅色主题，皮肤按设计不生效（面板会提示）

出口：`__LMGlass__.reset()` / `.set({veil:0.35})` / `.setTheme('liquid')` / `.reapply()` /
`__LMGlass__.open()` / `.close()`。

---

## 六、构建 / 安装

```powershell
node build.mjs                 # 或 powershell -File .\build.ps1
powershell -File .\install.ps1  # 兜底安装（首选客户端「插件 → 添加插件 → 选择本地目录」）
```

`build.mjs` 用 `JSON.stringify` 内联 CSS 与主题数据（旧版用模板串 + 反引号替换，
CSS 里一旦出现反引号/`${}` 就静默产出坏代码），并校验花括号配平、主题字段、
`node --check`。任一失败 → 构建失败，不产出坏包。

`install.ps1` 是 `link:` 登记，profile 路径从 `$env:DSH_PROFILE_DIR` 取
（旧版硬编码 `C:\Users\playz\...`，在这台机器上永远跑不通）；不复制文件、不杀进程。

---

## 七、已知限制

- **只在深色主题生效**：宿主深色 token 挂在 `body[data-ds-dark-theme]`；浅色底上强压深色会得到半深半浅的脏画面。
- **白色玻璃是 v1**：宿主少量组件直接用 `--dsw-static-*` 静态色（不走 alias），浅色雾面上可能出现零星深色残留。看到就报具体位置。
- **"纯透明"看到的是壁纸，不是系统桌面**：Electron 窗口本身不透明，皮肤无法穿透窗口。
- 窗口拖拽手柄位置按列边界计算，悬浮模式下和外框有 8px 视觉偏移（仅手感，不影响功能）。
