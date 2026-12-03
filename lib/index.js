/**
 * LM-Glass — 服务端入口。
 *
 * 纯客户端皮肤插件：所有工作都在 lib/client.js 里（注入 token 覆盖、壁纸层、
 * 设置面板）。宿主仍然需要一个包入口才能挂载/卸载，这里提供一个不注册任何
 * 服务的空 apply，保证 cordis 生命周期正常。
 */
export const name = 'LM-Glass'
export const inject = []

export function apply() {
  return () => {}
}
