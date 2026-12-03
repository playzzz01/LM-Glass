// LM-Glass / tools/contrast.mjs
// 皮肤可读性自检：把"壁纸 + 画布 veil"合成后的真实底色，和每个主题的 ink 做
// WCAG 对比度计算。
//
// v12 起：配色（tones）决定基底色，曝光度可调 0.5~2.2。
//   · 检查区间 = 默认曝光 1.0 与推荐上限 1.4（都要达标）
//   · 曝光 2.2 属于"用户自己拉满的极端档"，只打印 INFO，不判失败
//     （拉满时背景会变亮、对比度必然下降，这是使用者自己的选择）
//
//   node tools/contrast.mjs

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const skins = JSON.parse(readFileSync(join(root, '..', 'src', 'skins.json'), 'utf8'))
const tones = JSON.parse(readFileSync(join(root, '..', 'src', 'tones.json'), 'utf8'))

const BRIGHT = 1.15 // "背景亮度"默认值
const CHECKED = [1, 1.4]
const EXTREME = 2.2
// 目标按"亮背景也能成立"的档位定：正文 ≥ 8.5:1（远高于 WCAG AAA 的 7:1），
// 次要 ≥ 7:1（AAA），三级 ≥ 5:1，四级 ≥ 4.5:1（AA），最淡 ≥ 3:1。
// 正文定 8.5 而不是 9，是因为用户要求整体更亮：白色文字在亮壁纸上的上限
// 就在 8.8 左右，再高的门槛只能靠把界面压暗来满足，方向相反。
const TARGET = { '1': 8.5, '2': 7, '3': 5, '4': 4.5, '5': 3 }

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const triple = (s) => String(s).trim().split(/\s+/).map(Number)
const over = (top, bottom, alpha) => top.map((c, i) => c * alpha + bottom[i] * (1 - alpha))
const brighten = (rgb, x) => rgb.map((c) => Math.min(255, Math.max(0, c * x)))
const scale = (rgb, x) => rgb.map((c) => Math.min(255, Math.max(0, Math.round(c * x))))

const channel = (c) => {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}
const luminance = (rgb) =>
  0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2])
const contrast = (a, b) => {
  const la = luminance(a)
  const lb = luminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/** 某个 ink 档在"全部配色 × 全部曝光"下的最差对比度。 */
function worstRatio(skin, level, exposures) {
  let worst = { ratio: Infinity, where: '' }
  for (const tone of tones) {
    for (const exposure of exposures) {
      const base = scale(triple(tone.base), exposure)
      const veil = skin.veil
      const glow = skin.glow
      const glowPx = over(hex(tone.a1), hex(tone.bg1), 0.26 * glow)
      const brightWall = brighten(glowPx, skin.wall * BRIGHT)
      const darkWall = brighten(over([0, 0, 0], hex(tone.bg1), 0.30 * glow), skin.wall * BRIGHT)

      const canvasBright = over(base, brightWall, veil)
      const canvasDark = over(base, darkWall, veil)
      const film = triple(skin.film)
      const filmA = skin.alpha.film2
      const cardBright = over(film, canvasBright, filmA)
      const cardDark = over(film, canvasDark, filmA)

      const fg = hex(skin.ink[level])
      const ratio = Math.min(
        contrast(fg, canvasBright), contrast(fg, canvasDark),
        contrast(fg, cardBright), contrast(fg, cardDark),
      )
      if (ratio < worst.ratio) worst = { ratio, where: `${tone.n}@${exposure}` }
    }
  }
  return worst
}

let failed = 0
const lines = []

for (const [skinName, skin] of Object.entries(skins)) {
  lines.push(`\n${skin.label}  (${skinName})  veil=${skin.veil}`)
  for (const level of ['1', '2', '3', '4', '5']) {
    const worst = worstRatio(skin, level, CHECKED)
    const need = TARGET[level]
    const ok = worst.ratio >= need
    if (!ok) failed++
    lines.push(`  ${ok ? 'PASS' : 'FAIL'}  ink-${level} ${worst.ratio.toFixed(2)}:1  ` +
      `(目标 ≥ ${need}:1 · 最差于 ${worst.where})`)
  }
  const extreme = worstRatio(skin, '1', [EXTREME])
  lines.push(`  INFO  ink-1 在曝光 ${EXTREME} 下最差 ${extreme.ratio.toFixed(2)}:1（极端档，不计入检查）`)
}

console.log(lines.join('\n'))

if (failed > 0) {
  console.log(`\n${failed} 项不达标 —— 调 ink 或降 veil 之前不要发布。`)
  process.exit(1)
}
console.log('\n全部达标。')
