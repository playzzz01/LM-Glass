// LM-Glass / lib/titlebar-patch.js
//
// Windows 上 DSH 用 Electron 的 titleBarOverlay 画窗口控件，颜色取自
// chromeFallbackFill()（深色模式下是 #1b1b1c）。那是原生渲染，CSS 盖不住，
// 所以皮肤一换紫色，右上角就留一块近黑色的方框。
//
// 这里在宿主启动时做一次「等长字节替换」：把 overlay 的 color 改成全透明，
// 按钮区就透出网页内容。等长替换意味着 asar 内部所有文件偏移不变，不需要重打包。
//
// 缓存：把 asar 的 size+mtime 记到 profile 里，没变就不重复读 199MB。

import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

const ORIGINAL = 'chromeFallbackFill()'                 // 20 字节
const PATCHED = '"#00000000"' + ' '.repeat(9)           // 11 + 9 = 20 字节
const ANCHOR = 'titleBarOverlay: {\n\t\t\t\theight: 40,\n\t\t\t\tcolor: '

function cacheFile() {
  const dir = (process.env.DSH_PROFILE_DIR || '').trim()
  return join(dir || join(homedir(), '.dsh', 'profiles', 'desktop'), 'lm-glass.titlebar.json')
}

function readCache() {
  try { return JSON.parse(readFileSync(cacheFile(), 'utf8')) } catch { return {} }
}

function writeCache(obj) {
  try {
    const f = cacheFile()
    mkdirSync(dirname(f), { recursive: true })
    writeFileSync(f, JSON.stringify(obj, null, 2), 'utf8')
  } catch { /* 缓存写不了不影响补丁 */ }
}

/**
 * 给 app.asar 打/校对标题栏补丁。
 * 返回 { ok, state: 'patched' | 'already' | 'skipped' | 'failed', reason? }
 */
export function patchTitlebar() {
  const root = process.resourcesPath || ''
  if (!root) return { ok: false, state: 'skipped', reason: 'resourcesPath 不可用（非 Electron 主进程）' }
  const asar = join(root, 'app.asar')
  if (!existsSync(asar)) return { ok: false, state: 'skipped', reason: '找不到 app.asar' }

  let st
  try { st = statSync(asar) } catch { return { ok: false, state: 'failed', reason: '读不到 app.asar 状态' } }

  const cache = readCache()
  if (cache.size === st.size && cache.mtime === st.mtimeMs && cache.state) {
    return { ok: true, state: cache.state, reason: '缓存命中' }
  }

  let buf
  try { buf = readFileSync(asar) } catch (e) {
    return { ok: false, state: 'failed', reason: '读取 app.asar 失败: ' + (e && e.message) }
  }
  const text = buf.toString('latin1')
  const i = text.indexOf(ANCHOR)
  if (i < 0) {
    writeCache({ size: st.size, mtime: st.mtimeMs, state: 'anchor-missing' })
    return { ok: false, state: 'skipped', reason: '未找到 titleBarOverlay 锚点（宿主版本可能已变）' }
  }

  const at = i + ANCHOR.length
  const current = text.slice(at, at + ORIGINAL.length)
  if (current === PATCHED) {
    writeCache({ size: st.size, mtime: st.mtimeMs, state: 'already' })
    return { ok: true, state: 'already' }
  }
  if (current !== ORIGINAL) {
    writeCache({ size: st.size, mtime: st.mtimeMs, state: 'unexpected' })
    return { ok: false, state: 'skipped', reason: '该位置内容不是预期值，放弃修改' }
  }

  try {
    Buffer.from(PATCHED, 'latin1').copy(buf, at)
    writeFileSync(asar, buf)
  } catch (e) {
    return { ok: false, state: 'failed', reason: '写回 app.asar 失败: ' + (e && e.message) }
  }

  writeCache({ size: st.size, mtime: st.mtimeMs, state: 'patched', offset: at, at: new Date().toISOString() })
  return { ok: true, state: 'patched', offset: at }
}
