// LM-Glass / lib/index.js — 宿主侧：把皮肤参数持久化到 profile 里的磁盘文件
//
// 为什么不用 localStorage：它是按 origin 隔离的，而 DSH 桌面版每次启动的本地端口
// 可能不同（同一个 localStorage 换端口就读不到），表现为"每次重启都要重新设置"。
// 这里把状态写进 profile 目录，client 半通过 /lm-glass/api/state 读写。

import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { patchTitlebar } from './titlebar-patch.js'

const DEFAULT_PROFILE = join(homedir(), '.dsh', 'profiles', 'desktop')

function stateFile() {
  const dir = (process.env.DSH_PROFILE_DIR || '').trim()
  return join(dir || DEFAULT_PROFILE, 'lm-glass.state.json')
}

async function readState() {
  try {
    const raw = await readFile(stateFile(), 'utf8')
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

async function writeState(patch) {
  const file = stateFile()
  await mkdir(dirname(file), { recursive: true })
  const current = await readState()
  const next = { ...current, ...patch }
  await writeFile(file, JSON.stringify(next, null, 2), 'utf8')
  return next
}

function sendJson(res, code, body) {
  res.writeHead(code, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  res.end(JSON.stringify(body))
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 1e6) { try { req.destroy() } catch { /* 忽略 */ } }
    })
    req.on('end', () => {
      try {
        const parsed = JSON.parse(raw)
        resolve(parsed && typeof parsed === 'object' ? parsed : null)
      } catch {
        resolve(null)
      }
    })
    req.on('error', () => resolve(null))
  })
}

export default {
  inject: ['webServer'],
  apply(ctx) {
    // Windows 上窗口控件由 Electron 原生叠加层绘制，CSS 盖不住；这里在启动时
    // 把它的颜色改成透明（等长字节替换，不动 asar 结构）。失败一律静默 ——
    // 这只是「让顶栏配色不突兀」的加分项，不能因为它影响皮肤本体。
    try {
      const r = patchTitlebar()
      if (r && r.ok && (r.state === 'patched' || r.state === 'already')) {
        ctx.logger?.info?.('lm-glass: titlebar overlay ' + r.state)
      }
    } catch { /* 忽略 */ }

    ctx.effect(() => ctx.webServer.register({
      kind: 'prefix',
      path: '/lm-glass/api',
      handler: async (req, res) => {
        // 只接受本机回环来源：宿主的 connection 栅栏要的是它的登录凭据，
        // 皮肤存参数这种本机小接口拿不到也用不着，改由回环地址做信任边界。
        const remote = (req.socket && (req.socket.remoteAddress || '')) || ''
        const isLocal = remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1'
        if (!isLocal) {
          sendJson(res, 403, { ok: false, error: 'local only' })
          return
        }
        try {
          const url = new URL(req.url || '/', 'http://dsh.local')
          const path = url.pathname.replace(/\/+$/, '')
          const isState = path.endsWith('/lm-glass/api/state')

          if (isState && req.method === 'GET') {
            sendJson(res, 200, { ok: true, state: await readState() })
            return
          }
          if (isState && (req.method === 'PUT' || req.method === 'POST')) {
            const patch = await readBody(req)
            if (!patch) {
              sendJson(res, 400, { ok: false, error: 'body must be an object' })
              return
            }
            sendJson(res, 200, { ok: true, state: await writeState(patch) })
            return
          }
          sendJson(res, 404, { ok: false, error: 'not found' })
        } catch (error) {
          sendJson(res, 500, { ok: false, error: String((error && error.message) || error) })
        }
      },
    }), 'lm-glass: state api')
  },
}
