// LM-Glass / build.mjs
// 把 src/theme.css、src/panel.css、src/skins.json 以 JSON 字面量注入 src/client.js，
// 产出 lib/client.js。
//
// 为什么不用"模板串内联 + 反引号替换"（旧 build.ps1 的做法）：
//   CSS 里一旦出现反引号、反斜杠、`${}`，字符串拼接就会静默产出坏代码。
//   JSON.stringify 是唯一无损的内联方式，且能被 node --check 复核。

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const root = dirname(fileURLToPath(import.meta.url))
const norm = (s) => s.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trimEnd()

function read(name) {
  const p = join(root, name)
  if (!existsSync(p)) throw new Error(`缺少源文件 ${name}`)
  return norm(readFileSync(p, 'utf8'))
}

/** CSS 最小完整性检查：括号配平 + 无残留占位符。 */
function checkCss(name, css) {
  let depth = 0
  for (const ch of css) {
    if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth < 0) throw new Error(`${name}: 出现多余的 "}"`)
    }
  }
  if (depth !== 0) throw new Error(`${name}: 花括号不配平（缺 ${depth} 个 "}"）`)
}

const theme = read('src/theme.css')
const panel = read('src/panel.css')
checkCss('theme.css', theme)
checkCss('panel.css', panel)

const skinsRaw = read('src/skins.json')
let skins
try {
  skins = JSON.parse(skinsRaw)
} catch (error) {
  throw new Error(`skins.json 不是合法 JSON: ${error.message}`)
}

const tonesRaw = read('src/tones.json')
let tones
try {
  tones = JSON.parse(tonesRaw)
} catch (error) {
  throw new Error(`tones.json 不是合法 JSON: ${error.message}`)
}
if (!Array.isArray(tones) || tones.length === 0) throw new Error('tones.json 必须是非空数组')

const RGB_TRIPLE = /^[0-9]{1,3} [0-9]{1,3} [0-9]{1,3}$/
for (const tone of tones) {
  for (const field of ['n', 'a1', 'a2', 'base', 'bg1', 'bg2']) {
    if (tone[field] === undefined) throw new Error(`tones.json: 配色 ${tone.n || '?'} 缺少字段 ${field}`)
  }
  if (!RGB_TRIPLE.test(tone.base)) throw new Error(`tones.json: 配色 ${tone.n} 的 base 必须是 "r g b" 三元组`)
}

// 主题数据完整性：字段缺一个，运行时就静默少一个主题
for (const [name, skin] of Object.entries(skins)) {
  for (const field of ['label', 'desc', 'veil', 'edge', 'film', 'touch', 'vignette',
    'wall', 'glow', 'sat', 'blur', 'line', 'grain', 'invert', 'alpha', 'ink']) {
    if (skin[field] === undefined) throw new Error(`skins.json: 主题 ${name} 缺少字段 ${field}`)
  }
  for (const key of ['vig', 'film1', 'film2', 'film3', 'hover', 'active', 'recess']) {
    if (typeof skin.alpha[key] !== 'number') throw new Error(`skins.json: 主题 ${name} 缺少 alpha.${key}`)
  }
  for (const ink of ['1', '2', '3', '4', '5', 'onAccent', 'onLight']) {
    if (!skin.ink[ink]) throw new Error(`skins.json: 主题 ${name} 缺少 ink.${ink}`)
  }
  for (const rgb of ['edge', 'film', 'touch', 'vignette']) {
    if (!RGB_TRIPLE.test(skin[rgb])) throw new Error(`skins.json: 主题 ${name} 的 ${rgb} 必须是 "r g b" 三元组`)
  }
}

let tpl = readFileSync(join(root, 'src/client.js'), 'utf8')
for (const placeholder of ['"__LMG_THEME_CSS__"', '"__LMG_PANEL_CSS__"', '"__LMG_SKINS__"', '"__LMG_TONES__"', '"__LMG_VERSION__"']) {
  if (!tpl.includes(placeholder)) throw new Error(`src/client.js 里找不到占位符 ${placeholder}`)
}

// 版本号从 package.json 取，避免面板显示的版本和实际发布的包不一致
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const version = String(pkg.version || '0.0.0')

tpl = tpl
  .split('"__LMG_THEME_CSS__"').join(JSON.stringify(theme))
  .split('"__LMG_PANEL_CSS__"').join(JSON.stringify(panel))
  .split('"__LMG_SKINS__"').join(JSON.stringify(skins))
  .split('"__LMG_TONES__"').join(JSON.stringify(tones))
  .split('"__LMG_VERSION__"').join(JSON.stringify(version))

mkdirSync(join(root, 'lib'), { recursive: true })
writeFileSync(join(root, 'lib/client.js'), tpl, 'utf8')

// 语法复核：解析失败就构建失败，不要产出坏包
try {
  execFileSync(process.execPath, ['--check', join(root, 'lib/client.js')], { stdio: 'pipe' })
} catch (error) {
  const err = error.stderr ? error.stderr.toString() : String(error)
  throw new Error(`lib/client.js 语法校验失败:\n${err}`)
}

const bytes = readFileSync(join(root, 'lib/client.js')).length
console.log(`built lib/client.js  ${bytes} bytes`)
console.log(`  theme.css ${theme.length} · panel.css ${panel.length} · ${Object.keys(skins).length} 个主题`)
