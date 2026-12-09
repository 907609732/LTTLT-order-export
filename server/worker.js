// 灵兔 AI 电商平台买家订单导出工具 · 日活/使用次数统计后端
// 部署：Cloudflare Worker + KV。软件每次启动会 POST /report 上报一次启动。
export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    // 上报一次启动：installId 去重日活，累加使用次数
    if (url.pathname === '/report') {
      if (request.method !== 'POST') return json({ ok: false, error: 'method not allowed' }, 405)
      let body
      try { body = await request.json() } catch { return json({ ok: false, error: 'invalid json' }, 400) }
      const { installId, version, ts } = body || {}
      if (!isId(installId)) return json({ ok: false, error: 'installId required' }, 400)
      if (version !== undefined && version !== null && (typeof version !== 'string' || version.length > 32)) {
        return json({ ok: false, error: 'invalid version' }, 400)
      }
      const when = typeof ts === 'string' ? new Date(ts) : new Date()
      const date = (Number.isNaN(when.getTime()) ? new Date() : when).toISOString().slice(0, 10)
      // 每台设备每天一条，保留 60 天用于统计
      await env.TELEMETRY.put(`dau:${date}:${installId}`, String(version || ''), { expirationTtl: 60 * 86400 })
      // 使用次数累加（KV 最终一致，对统计足够）
      const countKey = `launch:${installId}`
      const prev = parseInt(await env.TELEMETRY.get(countKey) || '0', 10)
      await env.TELEMETRY.put(countKey, String(prev + 1))
      return json({ ok: true }, 200, true)
    }

    // 查询统计：未配置 ADMIN_TOKEN 时直接关闭，避免匿名读出全部 installId
    if (url.pathname === '/stats') {
      if (request.method !== 'GET') return json({ ok: false, error: 'method not allowed' }, 405)
      if (!env.ADMIN_TOKEN) return json({ ok: false, error: 'stats disabled' }, 503)
      if (!(await safeEqual(url.searchParams.get('token') || '', env.ADMIN_TOKEN))) {
        return json({ ok: false, error: 'forbidden' }, 403)
      }
      const days = Math.min(parseInt(url.searchParams.get('days') || '30', 10) || 30, 90)
      const dau = []
      for (let i = 0; i < days; i++) {
        const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10)
        const list = await env.TELEMETRY.list({ prefix: `dau:${d}:` })
        dau.push({ date: d, dau: list.keys.length })
      }
      let totalLaunches = 0
      const launches = await env.TELEMETRY.list({ prefix: 'launch:' })
      for (const k of launches.keys) totalLaunches += parseInt(await env.TELEMETRY.get(k.name) || '0', 10)
      return json({ days, dau, totalLaunches })
    }

    return json({ ok: false, error: 'not found' }, 404)
  }
}

function isId(value) {
  return typeof value === 'string' && value.length >= 8 && value.length <= 64 && /^[A-Za-z0-9-]+$/.test(value)
}

// 定长摘要 + 逐字节异或，避免按字节提前返回的比较时序差异。
async function safeEqual(a, b) {
  const encoder = new TextEncoder()
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(String(a))),
    crypto.subtle.digest('SHA-256', encoder.encode(String(b)))
  ])
  const va = new Uint8Array(ha), vb = new Uint8Array(hb)
  let diff = va.length ^ vb.length
  for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i]
  return diff === 0
}

function json(data, status = 200, allowOrigin = false) {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  // 只有启动上报需要跨源；统计接口不回显 CORS 头。
  if (allowOrigin) headers['Access-Control-Allow-Origin'] = '*'
  return new Response(JSON.stringify(data), { status, headers })
}
