// LM-Glass / tools/discover-test.mjs
// 专门测「结构发现」：用一棵可控的假 DOM（自带 computed style 表）验证
// 按 grid 列号认出 frame / sidebar / center / 座位的能力。
//
// 这是 v9 的关键机制：发现成功 → 单层玻璃（全局一致）；发现失败 → 退回旧行为。
// 所以它必须被单独验证，不能混在渲染测试里。
//
//   node tools/discover-test.mjs

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const code = readFileSync(join(root, '..', 'lib', 'client.js'), 'utf8')

const results = []
const check = (name, fn) => {
  try { fn(); results.push(`PASS  ${name}`) } catch (e) { results.push(`FAIL  ${name}\n      ${e.message || e}`) }
}

// ── 假 DOM：每个元素自带 style 表 ───────────────────────────────────────────
class FakeEl {
  constructor(name, style = {}) {
    this.name = name
    this.style = style
    this.attrs = new Map()
    this.children = []
    this.parentElement = null
    this.isConnected = true
    this.firstElementChild = null
    this.getBoundingClientRect = () => ({ left: 0, top: 0, width: 0, height: 0 })
  }
  rect(r) {
    this.getBoundingClientRect = () => ({ top: 0, left: 0, ...r })
    return this
  }
  append(...kids) {
    for (const kid of kids) {
      kid.parentElement = this
      this.children.push(kid)
    }
    this.firstElementChild = this.children[0] || null
    return this
  }
  setAttribute(k, v) { this.attrs.set(k, String(v)) }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null }
  hasAttribute(k) { return this.attrs.has(k) }
  removeAttribute(k) { this.attrs.delete(k) }
  /** 只支持 [attr] 选择器，够真实代码里的保险检查用了 */
  querySelector(selector) {
    const m = /\[([a-z-]+)\]/.exec(String(selector))
    if (!m) return null
    const walk = (node) => {
      for (const kid of node.children) {
        if (kid.hasAttribute(m[1])) return kid
        const found = walk(kid)
        if (found) return found
      }
      return null
    }
    return walk(this)
  }
}

const tree = {}
function build() {
  const rootEl = new FakeEl('#root', { display: 'block', gridColumnStart: 'auto' })
  const shell = new FakeEl('shell', { display: 'flex', gridColumnStart: 'auto' })
  const frame = new FakeEl('frame', { display: 'grid', gridColumnStart: 'auto' })
  const handleA = new FakeEl('handle-a', { display: 'block', gridColumnStart: 'auto', position: 'absolute' })
  const bottomRow = new FakeEl('bottomRow', { display: 'block', gridColumnStart: '1' })
  const sidebar = new FakeEl('sidebarCol', { display: 'block', gridColumnStart: '1' })
  const sidebarInner = new FakeEl('SidebarRoot', { display: 'flex', gridColumnStart: 'auto' })
  const center = new FakeEl('centerCol', { display: 'flex', gridColumnStart: '2' })
  const mainPanel = new FakeEl('mainPanel', { display: 'flex', gridColumnStart: 'auto' })
  const conv = new FakeEl('ConversationRoot', { display: 'flex', gridColumnStart: 'auto' })
  const body = new FakeEl('convBody', { display: 'flex', gridColumnStart: 'auto' })
  const scrollBody = new FakeEl('scrollBody', { display: 'flex', gridColumnStart: 'auto' })
  const seat = new FakeEl('composerSeat', { display: 'flex', gridColumnStart: 'auto', position: 'sticky' })
  const card = new FakeEl('composerCard', { display: 'flex', gridColumnStart: 'auto' })
  card.attrs.set('data-composer-card', '')

  // #root 旁边挂一个"设置窗口"（DSH 真实结构：带 data-shortcut-modal 属性的浮动窗）
  const overlay = new FakeEl('settingsWindow', {
    display: 'block', gridColumnStart: 'auto', position: 'fixed',
  })
  overlay.attrs.set('data-shortcut-modal', 'settings')
  overlay.attrs.set('role', 'dialog')
  overlay.getBoundingClientRect = () => ({ left: 200, top: 80, width: 600, height: 700 })

  // 一个"包住整个应用壳"的全屏容器：**绝对不能被当成覆盖页**
  // （上一版就是把它标成覆盖页，结果整块实底盖住了整个界面）
  const chrome = new FakeEl('appChrome', {
    display: 'block', gridColumnStart: 'auto', position: 'absolute',
  })
  chrome.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1440, height: 900 })

  sidebar.append(sidebarInner)
  seat.append(card)
  scrollBody.append(seat)
  body.append(scrollBody)
  conv.append(body)
  mainPanel.append(conv)
  center.append(mainPanel)
  frame.append(handleA, sidebar, center, bottomRow)
  shell.append(frame)
  chrome.append(rootEl)
  rootEl.append(shell)
  rootEl.id = 'root'

  // 真实几何：frame 全屏；侧栏最左、主面板其次；手柄 8px；底部行矮而宽
  frame.rect({ left: 0, top: 40, width: 1440, height: 1000 })
  sidebar.rect({ left: 0, top: 40, width: 300, height: 1000 })
  center.rect({ left: 300, top: 40, width: 1140, height: 1000 })
  handleA.rect({ left: 296, top: 40, width: 8, height: 1000 })
  bottomRow.rect({ left: 0, top: 1040, width: 1440, height: 60 })

  Object.assign(tree, { rootEl, shell, frame, sidebar, sidebarInner, center, mainPanel, conv, seat, card, overlay, chrome, bottomRow })
}

build()

const rootStyle = {
  props: new Map(),
  setProperty(k, v) { this.props.set(k, v) },
  removeProperty(k) { this.props.delete(k) },
  getPropertyValue(k) { return this.props.has(k) ? this.props.get(k) : '' },
}

const documentStub = {
  readyState: 'complete',
  documentElement: {
    style: rootStyle,
    attrs: new Map(),
    setAttribute(k, v) { this.attrs.set(k, String(v)) },
    getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null },
    hasAttribute(k) { return this.attrs.has(k) },
    removeAttribute(k) { this.attrs.delete(k) },
  },
  head: { appendChild() {} },
  body: {
    attrs: new Map(),
    children: [tree.chrome, tree.overlay],
    setAttribute(k, v) { this.attrs.set(k, String(v)) },
    getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null },
    hasAttribute(k) { return this.attrs.has(k) },
    removeAttribute(k) { this.attrs.delete(k) },
  },
  getElementById() { return tree.rootEl },
  createElement() { return { isConnected: false, attrs: new Map(), setAttribute() {}, remove() {} } },
  querySelectorAll(selector) {
    // 支持 '[attr]' 与 '[attr="value"]'，逗号分隔多选
    const specs = [...String(selector).matchAll(/\[([a-z-]+)(?:="([^"]*)")?\]/g)]
      .map((m) => ({ name: m[1], value: m[2] }))
    const out = []
    const walk = (el) => {
      if (specs.some((s) => el.hasAttribute(s.name) &&
        (s.value === undefined || el.getAttribute(s.name) === s.value))) out.push(el)
      for (const kid of el.children) walk(kid)
    }
    walk(tree.chrome)
    walk(tree.overlay)
    return out
  },
  querySelector(selector) {
    if (selector === '[data-lmg-frame]') {
      const found = tree.frame.hasAttribute('data-lmg-frame') ? tree.frame : null
      return found
    }
    if (selector === '[data-composer-card]') return tree.card
    return null
  },
  addEventListener() {},
  removeEventListener() {},
}

const win = {
  __ModuleLoader__: { pending: [], load(r) { this.pending.push(r) } },
  setTimeout: () => 0,
  clearTimeout: () => {},
  requestAnimationFrame: () => 0,
  cancelAnimationFrame: () => {},
  addEventListener() {},
  removeEventListener() {},
  innerWidth: 1440,
  innerHeight: 900,
}

const getComputedStyleStub = (el) => ({
  display: el.style.display || 'block',
  gridColumnStart: el.style.gridColumnStart || 'auto',
  position: el.style.position || 'static',
})

const reactStub = { createElement: () => ({}), useRef: (v) => ({ current: v }), useState: (v) => [v, () => {}], useEffect() {} }
const localStorageStub = { getItem: () => null, setItem() {} }

const run = new Function(
  'window', 'document', 'MutationObserver', 'localStorage', 'getComputedStyle',
  'requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout', 'clearTimeout',
  code,
)
run(win, documentStub, function () { return { observe() {}, disconnect() {} } }, localStorageStub,
  getComputedStyleStub, win.requestAnimationFrame, win.cancelAnimationFrame, win.setTimeout, win.clearTimeout)

const exportsObj = win.__ModuleLoader__.pending[0].factory((name) => {
  if (name === 'react') return reactStub
  throw new Error(`require(${name})`)
})

const cleanups = []
exportsObj.apply({
  effect(fn) { const d = fn(); if (typeof d === 'function') cleanups.push(d) },
  slots: { inject(name, cb) { cb() }, register() {} },
})

check('找到 frame（grid + 两个带列号的子元素）', () => {
  const found = win.__LMGlass__.discover()
  if (!found) throw new Error('discover 返回 false')
  if (!tree.frame.hasAttribute('data-lmg-frame')) throw new Error('frame 没打上标记')
})

check('按列号认出 sidebar / center，并打了 inner / main / conv', () => {
  if (!tree.sidebar.hasAttribute('data-lmg-sidebar')) throw new Error('sidebar 没标记')
  if (!tree.sidebarInner.hasAttribute('data-lmg-sidebar-inner')) throw new Error('sidebar 内层没标记')
  if (!tree.center.hasAttribute('data-lmg-center')) throw new Error('center 没标记')
  if (!tree.mainPanel.hasAttribute('data-lmg-main')) throw new Error('mainPanel 没标记')
  if (!tree.conv.hasAttribute('data-lmg-conv')) throw new Error('conversation root 没标记')
})

check('拖动手柄（无列号）不会被误认成列', () => {
  if (tree.handleA && tree.handleA.hasAttribute('data-lmg-sidebar')) throw new Error('手柄被误标记')
})

check('找到输入条座位（sticky 祖先）', () => {
  if (!tree.seat.hasAttribute('data-lmg-seat')) throw new Error('composer seat 没标记')
})

check('#root 旁边的浮层被标成覆盖页；包住整个应用壳的全屏容器绝不误标', () => {
  if (!tree.overlay.hasAttribute('data-lmg-page')) {
    throw new Error('body 直挂的浮层没被标成 data-lmg-page（设置页就是靠这个加实底）')
  }
  if (tree.chrome.hasAttribute('data-lmg-page')) {
    throw new Error('包住应用壳的全屏容器被误标成覆盖页 → 会把整个界面糊成一片色块')
  }
  if (tree.rootEl.hasAttribute('data-lmg-page')) throw new Error('#root 被误标成覆盖页')
  if (tree.frame.hasAttribute('data-lmg-page')) throw new Error('frame 被误标成覆盖页')
})

check('发现成功 → 切到单层玻璃（其余容器透明）', () => {
  documentStub.body.setAttribute('data-ds-dark-theme')
  win.__LMGlass__.reapply()
  if (rootStyle.getPropertyValue('--lmg-canvas') !== 'transparent') {
    throw new Error('--lmg-canvas 应为 transparent（单层玻璃）')
  }
  const applied = win.__LMGlass__.applied
  if (!applied.singleLayer) throw new Error('applied.singleLayer 应为 true')
})

check('重复发现是幂等的（不会重复标记 / 不会报错）', () => {
  const before = JSON.stringify([...tree.frame.attrs])
  win.__LMGlass__.discover()
  win.__LMGlass__.discover()
  const after = JSON.stringify([...tree.frame.attrs])
  if (before !== after) throw new Error('重复发现改变了标记')
})

check('卸载时把结构标记也清掉（不留后遗症）', () => {
  win.__LMGlass__.set({ enabled: false, theme: 'dark' })
  cleanups.forEach((fn) => fn())
  for (const el of [tree.frame, tree.sidebar, tree.sidebarInner, tree.center, tree.mainPanel, tree.conv, tree.seat]) {
    for (const key of ['data-lmg-frame', 'data-lmg-sidebar', 'data-lmg-sidebar-inner',
      'data-lmg-center', 'data-lmg-main', 'data-lmg-conv', 'data-lmg-seat']) {
      if (el.hasAttribute(key)) throw new Error(`${el.name} 卸载后残留 ${key}`)
    }
  }
})

console.log(results.join('\n'))
const failed = results.filter((r) => r.startsWith('FAIL'))
console.log(`\n${results.length - failed.length}/${results.length} 通过`)
if (failed.length) process.exit(1)
