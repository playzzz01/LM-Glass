window.__ModuleLoader__.load({
  id: 'LM-Glass',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    // CSS / 主题数据由 build.mjs 以 JSON 字面量注入（不做字符串拼接）
    const VERSION = "__LMG_VERSION__"
    const THEME_CSS = "__LMG_THEME_CSS__"
    const PANEL_CSS = "__LMG_PANEL_CSS__"
    const SKINS = "__LMG_SKINS__"
    // 配色 = 色相（强调色 + 玻璃基色 + 壁纸双色），主题 = 质感参数。
    // 两者分开，换配色时连底色一起换，不会出现"选了红色主题但底子还是蓝的"。
    const TONES = "__LMG_TONES__"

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
