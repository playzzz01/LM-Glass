// LM-Glass / tools/selftest.mjs
// 离线自检：在 Node 里用最小 DOM 桩跑一遍 lib/client.js 的工厂 + apply 路径。
//
// 目的不是测渲染（渲染只能在真实页面里看），而是把"静态发现不了"的运行时错误
// 挡在交付之前：拼错的 ctx API、apply 里对 document 的空引用、主题切换、
// 结构发现失败时的退路、卸载清理是否漏项。
//
//   node tools/selftest.mjs

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const code = readFileSync(join(root, '..', 'lib', 'client.js'), 'utf8')

const results = []
const check = (name, fn) => {
  try {
    fn()
    results.push(`PASS  ${name}`)
  } catch (error) {
    results.push(`FAIL  ${name}\n      ${error && error.message ? error.message : error}`)
  }
}

// ── 最小 DOM 桩 ────────────────────────────────────────────────────────────────
function makeDom() {
  const attrs = new Map()
  const rootEl = {
    style: {
      props: new Map(),
      setProperty(k, v) { this.props.set(k, v) },
      removeProperty(k) { this.props.delete(k) },
      getPropertyValue(k) { return this.props.has(k) ? this.props.get(k) : '' },
    },
    setAttribute(k, v) { attrs.set(k, String(v)) },
    removeAttribute(k) { attrs.delete(k) },
    getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null },
    hasAttribute(k) { return attrs.has(k) },
  }
  const bodyAttrs = new Set()
  const created = []
  const document = {
    readyState: 'complete',
    documentElement: rootEl,
    head: { appendChild(el) { el.isConnected = true; created.push(el) } },
    body: {
      setAttribute(k) { bodyAttrs.add(k) },
      removeAttribute(k) { bodyAttrs.delete(k) },
      hasAttribute(k) { return bodyAttrs.has(k) },
    },
    createElement() {
      return {
        isConnected: false,
        attrs: new Map(),
        textContent: '',
        setAttribute(k, v) { this.attrs.set(k, String(v)) },
        remove() { this.isConnected = false },
      }
    },
    getElementById() { return null },
    querySelectorAll() { return [] },
    querySelector() { return null },
    addEventListener() {},
    removeEventListener() {},
  }
  return { document, rootEl, bodyAttrs, created }
}

const reactStub = {
  createElement: () => ({ __element: true }),
  useRef: (v) => ({ current: v }),
  useState: (v) => [typeof v === 'function' ? v() : v, () => {}],
  useEffect: () => {},
}

const localStorageStub = {
  store: new Map(),
  getItem(k) { return this.store.has(k) ? this.store.get(k) : null },
  setItem(k, v) { this.store.set(k, String(v)) },
}

const win = {
  __ModuleLoader__: { pending: [], load(registration) { this.pending.push(registration) } },
  setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms || 0, 10)),
  clearTimeout: (t) => clearTimeout(t),
  requestAnimationFrame: (f) => setTimeout(f, 0),
  cancelAnimationFrame: (t) => clearTimeout(t),
  addEventListener: () => {},
  removeEventListener: () => {},
  innerWidth: 1440,
  innerHeight: 900,
}
const dom = makeDom()

const MutationObserverStub = function () {
  return { observe() {}, disconnect() {} }
}

const getComputedStyleStub = () => ({
  display: 'block',
  gridColumnStart: 'auto',
  position: 'static',
})

// 只提供被用到的全局；不污染 Node 全局对象
const run = new Function(
  'window', 'document', 'MutationObserver', 'localStorage', 'getComputedStyle',
  'requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout', 'clearTimeout',
  code,
)

run(
  win, dom.document, MutationObserverStub, localStorageStub, getComputedStyleStub,
  win.requestAnimationFrame, win.cancelAnimationFrame, win.setTimeout, win.clearTimeout,
)

check('注册 id 与包名一致（宿主的模块表 key 必须相等）', () => {
  if (!win.__ModuleLoader__) throw new Error('没有调用 window.__ModuleLoader__.load')
  const pending = win.__ModuleLoader__.pending
  if (pending.length !== 1) throw new Error(`期望 1 次注册，实际 ${pending.length}`)
  if (pending[0].id !== 'LM-Glass') throw new Error(`注册 id 是 ${JSON.stringify(pending[0].id)}，应为 LM-Glass`)
  if (win.__LMGlass__) throw new Error('工厂里有副作用：materialize 之前就动了 window')
})

// 工厂在 load 时只登记，不执行 —— 这里手动 materialize
let exportsObj = null
check('工厂 materialize 不抛错', () => {
  exportsObj = win.__ModuleLoader__.pending[0].factory((name) => {
    if (name === 'react') return reactStub
    throw new Error(`意料之外的 require(${JSON.stringify(name)})`)
  })
  if (!exportsObj || typeof exportsObj !== 'object') throw new Error('factory 没有返回 exports')
  if (typeof exportsObj.apply !== 'function') throw new Error('exports.apply 不是函数')
  if (!Array.isArray(exportsObj.inject) || exportsObj.inject[0] !== 'slots') {
    throw new Error(`exports.inject 应为 ['slots']，实际 ${JSON.stringify(exportsObj.inject)}`)
  }
})

// ── 跑 apply ─────────────────────────────────────────────────────────────────
const cleanups = []
const registered = []
const ctx = {
  effect(fn) {
    const disposer = fn()
    if (typeof disposer === 'function') cleanups.push(disposer)
    return () => {}
  },
  slots: {
    inject(name, cb) { registered.push({ name, cb }); cb(); return () => {} },
    register(options, component) {
      registered.push({ register: options })
      if (typeof component !== 'function') throw new Error(`slot ${options && options.name} 的组件不是函数`)
      return () => {}
    },
  },
}

check('apply 不抛错', () => { exportsObj.apply(ctx) })

check('主题样式标签已注入（且只有一份）', () => {
  const tags = dom.created.filter((el) => el.attrs.get('data-lm-glass-style') === '1')
  if (tags.length !== 1) throw new Error(`主题样式标签数量 ${tags.length}，应为 1`)
  if (!tags[0].textContent.includes('--dsw-alias-bg-base')) throw new Error('主题 CSS 内容不对')
  if (!tags[0].textContent.includes('[data-lmg-frame]')) throw new Error('主题 CSS 缺少结构规则')
})

check('面板样式标签已注入', () => {
  const tags = dom.created.filter((el) => el.attrs.get('data-lm-glass-ui') === '1')
  if (tags.length !== 1) throw new Error(`面板样式标签数量 ${tags.length}，应为 1`)
  if (!tags[0].textContent.includes('.lmg-dock')) throw new Error('面板 CSS 内容不对')
  if (!tags[0].textContent.includes('.lmg-skin')) throw new Error('面板 CSS 缺少主题选择器样式')
})

check('两个 slot 都注册了（overlay + 侧栏按钮）', () => {
  const names = registered.filter((r) => r.register).map((r) => r.register.name)
  if (!names.includes('shell.overlay')) throw new Error('没注册 shell.overlay')
  if (!names.includes('sidebar.footer.action')) throw new Error('没注册 sidebar.footer.action')
})

check('浅色主题下不挂皮肤（守卫生效）', () => {
  if (dom.rootEl.hasAttribute('data-lm-glass')) throw new Error('没有深色主题却挂上了皮肤属性')
})

check('深色主题后挂上主题名 + 写入全部变量', () => {
  dom.document.body.setAttribute('data-ds-dark-theme')
  win.__LMGlass__.reapply()
  if (dom.rootEl.getAttribute('data-lm-glass') !== 'dark') {
    throw new Error(`data-lm-glass 应为 dark，实际 ${dom.rootEl.getAttribute('data-lm-glass')}`)
  }
  const vars = ['--lmg-veil', '--lmg-blur', '--lmg-radius', '--lmg-line', '--lmg-bright',
    '--lmg-base-rgb', '--lmg-edge-rgb', '--lmg-side-rgb', '--lmg-wall', '--lmg-glow',
    '--lmg-bg1', '--lmg-bg2', '--lmg-a1', '--lmg-a2',
    '--lmg-ink-1', '--lmg-ink-5', '--lmg-ink-onAccent', '--lmg-ink-onLight']
  const missing = vars.filter((v) => !dom.rootEl.style.props.has(v))
  if (missing.length) throw new Error(`缺变量 ${missing.join(', ')}`)
})

check('结构发现失败时退回"处处上色"（不丢底）', () => {
  // 桩里没有 grid 容器 → discover 必然失败 → --lmg-canvas 必须是空的（走 CSS 兜底）
  if (dom.rootEl.style.getPropertyValue('--lmg-canvas') === 'transparent') {
    throw new Error('发现失败时不该切到单层模式')
  }
  const applied = win.__LMGlass__.applied
  if (applied.frame || applied.sidebar) throw new Error('桩里不该发现 frame/sidebar')
})

check('几何是固定值（那三个拖了看不出变化的滑块已删）', () => {
  const state = win.__LMGlass__.state
  if (state.seam !== undefined) throw new Error('seam 状态应已删除')
  if (state.gap !== undefined) throw new Error('gap 状态应已删除')
  if (state.seamShadow !== undefined) throw new Error('seamShadow 状态应已删除')
  if (state.split !== undefined) throw new Error('split 开关应已删除')
  // 全局阴影是唯一还留在面板上的阴影旋钮
  if (!(state.shadow >= 0 && state.shadow <= 100)) throw new Error(`shadow 应 0-100，实际 ${state.shadow}`)
})

check('主题表只剩三套（白色玻璃已删除，防止再被加回来）', () => {
  const order = ['dark', 'clear', 'liquid']
  for (const name of order) {
    win.__LMGlass__.setTheme(name)
    if (dom.rootEl.getAttribute('data-lm-glass') !== name) {
      throw new Error(`主题 ${name} 没生效`)
    }
  }
  win.__LMGlass__.setTheme('frost')
  if (dom.rootEl.getAttribute('data-lm-glass') === 'frost') throw new Error('frost 应该不存在了')
  win.__LMGlass__.setTheme('dark')
})

check('切换主题会套用该主题默认值', () => {
  win.__LMGlass__.setTheme('clear')
  if (dom.rootEl.style.props.get('--lmg-veil') !== '0.3') throw new Error('纯透明 veil 默认应是 0.3')
  win.__LMGlass__.setTheme('liquid')
  if (dom.rootEl.getAttribute('data-lmg-sheen') !== '1') throw new Error('液态玻璃没开流动高光')
  win.__LMGlass__.setTheme('dark')
  if (dom.rootEl.getAttribute('data-lmg-sheen')) throw new Error('切回深色玻璃没关流动高光')
})

check('旧存档量纲迁移（旧值 1 不能被当成 1%，否则整套配色变灰）', () => {
  const src = readFileSync(new URL('../src/client.js', import.meta.url), 'utf8')
  if (!src.includes('legacyTo100(raw.bright, 2.2)')) throw new Error('亮度没有做量纲迁移')
  if (!src.includes('legacyTo100(raw.exposure, 2.2)')) throw new Error('曝光没有做量纲迁移')
  if (!src.includes('legacyTo100(raw.pageAlpha, 1)')) throw new Error('设置页不透明度没有做量纲迁移')
})

check('换配色要连基底色和壁纸双色一起换（否则选红色还是蓝底）', () => {
  const before = dom.rootEl.style.props.get('--lmg-bg1')
  win.__LMGlass__.set({ tone: 4, exposure: 32, sat: 1 })
  const base = dom.rootEl.style.props.get('--lmg-base-rgb')
  if (base !== '18 8 12') throw new Error(`酒红基底应为 "18 8 12"，实际 "${base}"`)
  const bg1 = dom.rootEl.style.props.get('--lmg-bg1')
  if (!/^#[0-9a-f]{6}$/.test(bg1)) throw new Error(`壁纸底色不是合法 hex：${bg1}`)
  if (bg1 === before) throw new Error('酒红壁纸底色没跟着换')
  if (dom.rootEl.style.props.get('--lmg-a1') !== '#f43f5e') throw new Error('酒红强调色不对')
  win.__LMGlass__.set({ tone: 0 })
})

check('曝光度只提亮玻璃基色，不动壁纸色（与"背景亮度"各管一摊）', () => {
  win.__LMGlass__.set({ tone: 0, sat: 1, exposure: 30 })
  const bg1 = dom.rootEl.style.props.get('--lmg-bg1')
  win.__LMGlass__.set({ exposure: 100 })
  const channels = dom.rootEl.style.props.get('--lmg-base-rgb').split(' ').map(Number)
  // 曝光 100 → 系数 3.2，12×3.2 ≈ 38
  if (channels[0] !== 38) throw new Error(`曝光 100 时 12×3.2 应为 38，实际 ${channels[0]}`)
  if (dom.rootEl.style.props.get('--lmg-bg1') !== bg1) throw new Error('曝光不该改壁纸色')
  win.__LMGlass__.set({ exposure: 30 })
})

check('壁纸亮度在 JS 里预乘（CSS 不再用全屏 filter: brightness）', () => {
  const css = dom.created.find((el) => el.attrs.get('data-lm-glass-style') === '1').textContent
  if (/filter:\s*brightness\(/.test(css)) throw new Error('还在用全屏 brightness 滤镜（拖动窗口会卡）')
  const src = readFileSync(new URL('../src/client.js', import.meta.url), 'utf8')
  if (!src.includes('liftHex(tone.bg1')) throw new Error('壁纸亮度没有预乘进 bg1')
})

check('悬浮两片基色完全相同（差异会在边界上显出一条亮度突变线）', () => {
  const base = dom.rootEl.style.props.get('--lmg-base-rgb')
  const side = dom.rootEl.style.props.get('--lmg-side-rgb')
  if (side !== base) throw new Error(`侧栏基色 "${side}" 与主面板 "${base}" 不一致`)
})

check('所有表面透明度都挂在 veil 上（不再写死 alpha）', () => {
  const css = dom.created.find((el) => el.attrs.get('data-lm-glass-style') === '1').textContent
  const derived = [
    '--dsw-alias-markdown-code-block: rgb(var(--lmg-base-rgb) / clamp(.9, calc(var(--lmg-veil) * 2.4), 1))',
    '--dsw-specific-input-major: rgb(var(--lmg-input-rgb) / var(--lmg-input-alpha, .55))',
    '--dsw-menu-surface-fill: rgb(var(--lmg-base-rgb) / clamp(.5, calc(var(--lmg-veil) * 2.1), .97))',
    '--dsw-alias-settings-card-fill: rgb(var(--lmg-base-rgb) / clamp(.3, calc(var(--lmg-veil) + .2), .95))',
  ]
  for (const line of derived) {
    if (!css.includes(line)) throw new Error(`缺少 veil 派生声明：${line}`)
  }
})

check('颗粒层已彻底移除（2px 点阵无论怎么画都是规则格子，且本身开销大）', () => {
  const css = dom.created.find((el) => el.attrs.get('data-lm-glass-style') === '1').textContent
  if (css.includes('body::after')) throw new Error('颗粒层还在')
  if (css.includes('var(--lmg-grain-layer)')) throw new Error('背景里还挂着颗粒层')
})

check('颜色饱和真的生效（JS 调色，不靠全屏 filter）', () => {
  win.__LMGlass__.set({ sat: 1 })
  const full = dom.rootEl.style.props.get('--lmg-bg1')
  win.__LMGlass__.set({ sat: 0 })
  const gray = dom.rootEl.style.props.get('--lmg-bg1')
  const g = gray.replace('#', '').match(/../g).map(Number)
  if (Math.abs(parseInt(g[0], 16) - parseInt(g[2], 16)) > 1) throw new Error(`饱和 0 时应是灰阶，实际 ${gray}`)
  win.__LMGlass__.set({ sat: 1 })
  if (dom.rootEl.style.props.get('--lmg-bg1') !== full) throw new Error('饱和恢复后颜色没变回来')
  // 强调色也要跟着饱和走
  if (!win.__LMGlass__.state.sat) throw new Error('sat 状态丢失')
})

check('壁纸是液态波纹（transform 动画 + 零全屏 filter）', () => {
  const css = dom.created.find((el) => el.attrs.get('data-lm-glass-style') === '1').textContent
  if (!css.includes('@keyframes lmg-wave')) throw new Error('没有波纹动画')
  if (!css.includes('animation: lmg-wave')) throw new Error('壁纸没接上波纹动画')
  if (!css.includes('will-change: transform')) throw new Error('波纹层缺少 will-change: transform')
  // 全屏 filter 会让窗口拖动掉帧，波纹只能靠渐变软边 + transform
  // 全屏 filter 会让窗口拖动掉帧；先剔除所有 backdrop-filter（那是允许的局部模糊）
  const noBackdrop = css.replace(/-?(webkit-)?backdrop-filter[^;]*;/g, '')
  if (/filter:\s*(brightness|blur|saturate)\(/.test(noBackdrop)) throw new Error('还有全屏 filter')
})

check('悬浮总开关：一个开关同时控制两片', () => {
  const css = dom.created.find((el) => el.attrs.get('data-lm-glass-style') === '1').textContent
  if (!css.includes('[data-lmg-nolfloat]')) throw new Error('缺少"关闭悬浮"的样式')
  if (!css.includes('[data-lmg-norfloat]')) throw new Error('缺少"关闭悬浮"的样式')
  const state = win.__LMGlass__.state
  if (state.floatAll !== true) throw new Error('悬浮默认应为开')
  if (state.floatLeft !== undefined) throw new Error('左侧独立开关应已删除')
  if (state.floatRight !== undefined) throw new Error('右侧独立开关应已删除')
  win.__LMGlass__.set({ floatAll: false })
  if (!dom.rootEl.hasAttribute('data-lmg-nolfloat')) throw new Error('关掉悬浮后左侧仍悬浮')
  if (!dom.rootEl.hasAttribute('data-lmg-norfloat')) throw new Error('关掉悬浮后右侧仍悬浮')
  win.__LMGlass__.set({ floatAll: true })
  if (dom.rootEl.hasAttribute('data-lmg-nolfloat') || dom.rootEl.hasAttribute('data-lmg-norfloat')) {
    throw new Error('重新开启后属性没清掉')
  }
})

check('标题栏区域的小块会被清底（窗口控制按钮那一块不再是黑块）', () => {
  const css = dom.created.find((el) => el.attrs.get('data-lm-glass-style') === '1').textContent
  if (!css.includes('[data-lmg-notitle]')) throw new Error('缺少标题栏清底规则')
  const src = readFileSync(new URL('../src/client.js', import.meta.url), 'utf8')
  if (!src.includes('const tagTitlebar = function')) throw new Error('没有按位置识别标题栏区域')
})

check('面板是中文单语（语言切换只做在 README，不做进面板）', () => {
  const src = readFileSync(new URL('../src/client.js', import.meta.url), 'utf8')
  if (src.includes("en: {") && src.includes('Floating panes')) throw new Error('面板又冒出英文文案表')
  if (src.includes('lmg-lang')) throw new Error('面板又冒出语言切换按钮')
  if (/state\.lang/.test(src)) throw new Error('state 里又冒出 lang')
})

check('参数持久化到磁盘（localStorage 按 origin 隔离，重启换端口会丢）', () => {
  const host = readFileSync(new URL('../lib/index.js', import.meta.url), 'utf8')
  if (!host.includes('/lm-glass/api')) throw new Error('宿主侧没有状态路由')
  if (!host.includes('lm-glass.state.json')) throw new Error('宿主侧没有写磁盘文件')
  if (!host.includes('webServer.register')) throw new Error('宿主侧没有注册路由')
  const src = readFileSync(new URL('../src/client.js', import.meta.url), 'utf8')
  if (!src.includes('hydrateFromServer')) throw new Error('客户端没有启动时拉取磁盘状态')
  if (!src.includes("method: 'PUT'")) throw new Error('客户端没有把参数写回磁盘')
})

check('输入框模糊不依赖根属性（宿主重渲染抖动不会让它闪没）', () => {
  const css = readFileSync(new URL('../src/theme.css', import.meta.url), 'utf8')
  if (!/html:not\(\[data-lmg-off\]\)\s*\[data-composer-card\]/.test(css)) {
    throw new Error('composer 模糊规则仍挂在 [data-lm-glass] 前缀上')
  }
  const js = readFileSync(new URL('../src/client.js', import.meta.url), 'utf8')
  if (!js.includes("data-lmg-off")) throw new Error('客户端没有设置 data-lmg-off 反向开关')
})

check('浮层（悬停预览/tooltip）补齐底色与模糊', () => {
  const css = readFileSync(new URL('../src/theme.css', import.meta.url), 'utf8')
  if (!css.includes('[role="tooltip"]')) throw new Error('缺少 tooltip 浮层兜底规则')
  const i = css.indexOf('[role="tooltip"]')
  const block = css.slice(i, css.indexOf('}', i))
  if (!block.includes('backdrop-filter')) throw new Error('浮层没有模糊')
  if (!block.includes('background')) throw new Error('浮层没有底色（会继承 bg-base=transparent 变全透明）')
})

check('工具栏按钮不再是一块死灰', () => {
  const css = dom.created.find((el) => el.attrs.get('data-lm-glass-style') === '1').textContent
  if (!css.includes('--dsw-alias-button-tool-bar-fill: rgb(var(--lmg-film-rgb) / .03)')) {
    throw new Error('窗口控制按钮底还在用宿主的灰 50%')
  }
})

check('输入条模糊由面板「模糊」滑块控制', () => {
  const css = dom.created.find((el) => el.attrs.get('data-lm-glass-style') === '1').textContent
  const start = css.indexOf('html:not([data-lmg-off]) [data-composer-card] {')
  const end = css.indexOf('}', start)
  const block = css.slice(start, end)
  if (!/blur\(\s*(min\()?var\(--lmg-blur\)/.test(block)) throw new Error('输入条模糊没有走面板的「模糊」滑块')
  // 代码预览卡片（pre 的直接父）也要有模糊，否则糊的是它背后一层平色
  if (!css.includes('[data-lmg-conv] :has(> pre)')) throw new Error('代码预览卡片没有半透明 + 模糊')
  // 模糊必须有上限：Chromium 在 blur 半径超过元素尺寸时会退化成透明
  if (!/blur\(min\(var\(--lmg-blur\), 24px\)\)/.test(css)) throw new Error('模糊没有 24px 上限（过大时会变透明）')
  if (!css.includes('blur(min(var(--lmg-blur), 10px))')) throw new Error('代码块没有真模糊规则')
  if (!css.includes('[data-lmg-noblur]')) throw new Error('blur=0 时没有摘掉 backdrop-filter 的规则')
})

check('滚动条宽度被清零（竖条/横条彻底不渲染）', () => {
  const css = dom.created.find((el) => el.attrs.get('data-lm-glass-style') === '1').textContent
  if (!css.includes('--dsh-scrollbar-width: 0px')) throw new Error('没有把滚动条宽度清零')
})

check('悬浮几何（14:12 实测版）：外距 8 / 外扩 12 / 缝 12 / 双向投影压缝', () => {
  const css = dom.created.find((el) => el.attrs.get('data-lm-glass-style') === '1').textContent
  if (!css.includes('margin: 8px calc(var(--lmg-seam) * -1) 2px 8px')) throw new Error('侧栏外距/外扩不对')
  if (!css.includes('margin: 8px 8px 2px calc(var(--lmg-seam) + var(--lmg-gap))')) throw new Error('主面板左缘公式不对')
  if (!css.includes('grid-template-rows: minmax(0, 1fr) 0px !important')) throw new Error('状态栏那一行没有压成 0 高（底部会留空白）')
  if (!css.includes('--lmg-seam: 12px')) throw new Error('外扩应固定 12px')
  if (!css.includes('--lmg-gap: 12px')) throw new Error('缝宽应固定 12px')
  if (!css.includes('--lmg-shadow: 0.5')) throw new Error('缝里的阴影默认强度应为 0.5')
  const ruleStart = css.indexOf('html[data-lm-glass] [data-lmg-sidebar] {')
  const slabBlock = css.slice(ruleStart, ruleStart + 900)
  if (!/rgb\(0 0 0 \/ var\(--lmg-shadow\)/.test(slabBlock)) throw new Error('缝里的阴影没有挂到 --lmg-shadow')
  if (slabBlock.includes('overflow: hidden')) throw new Error('侧栏悬浮片仍在裁切内容')
  if (/0 0 0 \.5px/.test(slabBlock)) throw new Error('悬浮片里还有 0 0 0 .5px 描边环')
})

check('设置窗口：CSS 直接命中宿主属性，且不依赖 JS 标记（避免闪两下）', () => {
  const css = dom.created.find((el) => el.attrs.get('data-lm-glass-style') === '1').textContent
  const state = win.__LMGlass__.state
  if (!(state.pageAlpha >= 0)) throw new Error(`pageAlpha 默认异常：${state.pageAlpha}`)
  if (dom.rootEl.style.props.get('--lmg-page-alpha') !== String(state.pageAlpha / 100)) {
    throw new Error('--lmg-page-alpha 没写入')
  }
  if (!css.includes('[data-shortcut-modal="settings"]')) {
    throw new Error('没有用宿主公开属性直接命中设置窗口')
  }
  if (!css.includes('background-color: rgb(var(--lmg-base-rgb) / var(--lmg-page-alpha, .3))')) {
    throw new Error('设置窗口底色没有走独立的 pageAlpha')
  }
  // 设置窗口现在**要**有 backdrop-filter，且必须跟随面板「模糊」滑块
  const sel = css.indexOf('[data-shortcut-modal="settings"]')
  const open = css.indexOf('{', sel)
  const close = css.indexOf('}', open)
  const pageBlock = css.slice(open, close)
  if (!/backdrop-filter:\s*blur\(\s*(min\()?var\(--lmg-blur\)/.test(pageBlock)) {
    throw new Error('设置窗口的背景模糊没有跟随 --lmg-blur')
  }
})

check('代码块底色跟随配色基色，不是纯黑', () => {
  const css = dom.created.find((el) => el.attrs.get('data-lm-glass-style') === '1').textContent
  if (!css.includes('--dsw-alias-markdown-code-block: rgb(var(--lmg-base-rgb)')) {
    throw new Error('代码块底色还在用纯黑（vignette）')
  }
})

check('底部行也有玻璃底（否则底部一条空槽）', () => {
  const css = dom.created.find((el) => el.attrs.get('data-lm-glass-style') === '1').textContent
  if (!css.includes('[data-lmg-bottom]')) throw new Error('底部行没有玻璃底规则')
})

check('三档质感参数（厚度/饱和度/磨砂度）都能写进变量', () => {
  win.__LMGlass__.set({ veil: 0.5, sat: 1.4, grain: 0.09 })
  if (dom.rootEl.style.props.get('--lmg-veil') !== '0.5') throw new Error('厚度没写入')
  if (dom.rootEl.style.props.get('--lmg-sat') !== '1.4') throw new Error('饱和度没写入')
  if (dom.rootEl.style.props.get('--lmg-grain') !== '0.09') throw new Error('磨砂度没写入')
})

check('切换主题会带上该主题的质感默认值', () => {
  win.__LMGlass__.set({ veil: 0.9, sat: 5, grain: 0.9 })
  win.__LMGlass__.setTheme('liquid')
  const s = win.__LMGlass__.state
  if (s.veil !== 0.42) throw new Error(`液态玻璃 veil 应为 0.42，实际 ${s.veil}`)
  if (Math.abs(s.sat - 1.3) > 1e-9) throw new Error(`液态玻璃 sat 应为 1.3，实际 ${s.sat}`)
  if (Math.abs(s.grain) > 1e-9) throw new Error(`液态玻璃 grain 默认应为 0（颗粒默认关闭），实际 ${s.grain}`)
  win.__LMGlass__.setTheme('dark')
})

check('调参即时写入变量（面板调参链路）', () => {
  win.__LMGlass__.set({ veil: 0.71, tone: 2, sat: 1 })
  if (dom.rootEl.style.props.get('--lmg-veil') !== '0.71') throw new Error('--lmg-veil 没更新')
  if (dom.rootEl.style.props.get('--lmg-a1') !== '#8b5cf6') throw new Error('配色没切到「紫夜」')
})

check('关掉开关后撤销皮肤（不留半截皮肤）', () => {
  win.__LMGlass__.set({ enabled: false })
  if (dom.rootEl.hasAttribute('data-lm-glass')) throw new Error('enabled=false 时仍挂着 data-lm-glass')
  if (dom.rootEl.hasAttribute('data-lmg-float')) throw new Error('关闭后还应撤掉悬浮标记')
  win.__LMGlass__.set({ enabled: true })
  if (!dom.rootEl.hasAttribute('data-lm-glass')) throw new Error('重新启用后应挂回 data-lm-glass')
})

check('卸载时把样式/属性/变量全部清干净', () => {
  cleanups.forEach((fn) => fn())
  if (dom.rootEl.hasAttribute('data-lm-glass')) throw new Error('卸载后 attribute 还在')
  if (dom.rootEl.style.props.size !== 0) throw new Error(`卸载后仍有残留变量: ${[...dom.rootEl.style.props.keys()].join(', ')}`)
  if (dom.created.some((el) => el.isConnected)) throw new Error('卸载后样式标签仍挂在 head 上')
})

console.log(results.join('\n'))
const failed = results.filter((r) => r.startsWith('FAIL'))
console.log(`\n${results.length - failed.length}/${results.length} 通过`)
if (failed.length) process.exit(1)
