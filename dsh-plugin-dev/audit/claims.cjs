#!/usr/bin/env node
'use strict'
// claims — 关于「kix 机制自身」的断言的唯一读数口径。
//
// 为什么存在：2026-12-04 复盘发现，对**自家机制**的价值/使用率断言反复出错，
// 而外部代码的结论很少错。差别不在谨慎程度，而在口径——外部代码有 file:line
// 可钉死，自家机制的读数（日志、会话计数）没有权威定义，随手选一个就当事实：
//   · 数日志 → 漏掉不写日志的 deny（kix-guards 的 deny 只出现在 tool result）
//   · 读 session header 的 agentPreset → 是创建时值，不是运行期选择
//   · 把正文引用算成事件 → 把"读过 gate 文案"当成"被 gate 拒绝"
// 本脚本把这三个口径固定下来，任何文档里的「0 次 / 从未 / 已落地」都应引用它的输出。
//
// 用法：
//   node dsh-plugin-dev/audit/claims.cjs            # 人类可读
//   node dsh-plugin-dev/audit/claims.cjs --json     # 机器可读
//   DSH_HOME=/path node ... claims.cjs              # 非默认部署
//
// 依赖：解压 .zstd 需要 zstd 可执行文件（或 Node 内置 zstdDecompressSync）。
// 两者都没有时跳过会话维度并显式标注 skipped，不伪造 0。

const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { spawnSync } = require('node:child_process')

const DSH_HOME = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
const SESSIONS = path.join(DSH_HOME, 'sessions')
const LOGS = path.join(DSH_HOME, 'logs')

// 口径常量：改这些等于改口径，必须在 commit message 里说明。
const GUARD_DENY_MARK = 'BLAST RADIUS'
const BUDGET_GATE_MARK = 'kix-budget gate'
const BUDGET_PRUNE_MARK = 'eager prune landed'
const KIX_TOOLS = new Set(['probe', 'browser', 'experience'])
// 自我污染（2026-12-06 falsifier 实证）：审计脚本自己的调用与输出会出现在会话里
// （tool/call 的参数、tool/result 的输出），把它们算成证据会让计数随"跑了几次审计"上涨。
// 任何含该标记的记录一律跳过。
const SELF_MARK = 'claims.cjs'
const WATCHED_PLUGINS = [
  'kix-guards', 'kix-orchestration', 'kix-budget', 'kix-discipline', 'kix-focus',
  'kix-consistency', 'kix-cost', 'kix-route', 'kix-settle', 'kix-signal',
  'kix-stalled', 'kix-webhook', 'kix-browser', 'kix-probe', 'kix-mem', 'kix-commands',
]

// ── 解压：优先 Node 内置，其次 zstd CLI，都不行则标记 skipped ──────────────
let zlib = null
try { zlib = require('node:zlib') } catch { /* 老 Node */ }
const hasBuiltin = Boolean(zlib && typeof zlib.zstdDecompressSync === 'function')
const hasCli = spawnSync('zstd', ['--version'], { stdio: 'ignore' }).status === 0

function readSession(file) {
  try {
    if (hasBuiltin) return zlib.zstdDecompressSync(fs.readFileSync(file)).toString('utf8')
    if (hasCli) {
      const out = spawnSync('zstd', ['-dc', file], { maxBuffer: 512 * 1024 * 1024 })
      if (out.status !== 0) return null
      return out.stdout.toString('utf8')
    }
  } catch { /* 单文件损坏不影响整体 */ }
  return null
}

function listSessionFiles() {
  const files = []
  let workspaces = []
  try { workspaces = fs.readdirSync(SESSIONS) } catch { return files }
  for (const ws of workspaces) {
    const dir = path.join(SESSIONS, ws)
    let entries = []
    try { entries = fs.readdirSync(dir) } catch { continue }
    for (const entry of entries) {
      const sub = path.join(dir, entry)
      let inner = []
      try { inner = fs.readdirSync(sub) } catch { continue }
      for (const name of inner) {
        if (name.endsWith('.zstd')) files.push({ workspace: ws, dir: entry, file: path.join(sub, name) })
      }
    }
  }
  return files
}

function textOfMessage(data) {
  const message = (data && data.message) || data || {}
  const content = message.content
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content.filter((part) => part && typeof part.text === 'string').map((part) => part.text).join('')
}

// ── 采集 ───────────────────────────────────────────────────────────────────
const result = {
  generatedAt: new Date().toISOString(),
  dshHome: DSH_HOME,
  zstd: hasBuiltin ? 'node-builtin' : hasCli ? 'cli' : 'unavailable',
  sessions: { total: 0, byDepth: {}, byWorkspace: {}, skipped: 0, measured: false },
  preset: {
    // 权威：运行期选择事件
    selected: {},
    // 不可靠：session header 的创建时值（保留只为显示偏差，不用于任何结论）
    header: {},
    headerIsUnreliable: true,
  },
  tools: { calls: 0, kixCalls: 0, byName: {} },
  guards: { denials: 0, mentions: 0, measured: false },
  budget: { gateDenials: 0, prunes: 0, measured: false },
  plugins: {},
}

const files = listSessionFiles()
const seenSession = new Set()
const seenCall = new Set()
const seenSelected = new Set()
const seenPruneAt = new Set()
for (const { workspace, file } of files) {
  const raw = readSession(file)
  if (raw === null) { result.sessions.skipped += 1; continue }
  result.sessions.total += 1
  result.sessions.byWorkspace[workspace] = (result.sessions.byWorkspace[workspace] || 0) + 1
  let depth = 0
  for (const line of raw.split('\n')) {
    if (!line || line[0] !== '{') continue
    let rec
    try { rec = JSON.parse(line) } catch { continue }
    const type = rec.type
    const data = rec.data || {}
    if (type === 'session') {
      // 注意：session 头字段在记录顶层（不在 data 里）。早期版本读 data 会全部读成 none。
      depth = Number(rec.delegationDepth) || 0
      const key = String(rec.id || file)
      if (!seenSession.has(key)) {
        seenSession.add(key)
        const p = rec.agentPreset || '(none)'
        result.preset.header[p] = (result.preset.header[p] || 0) + 1
        const dkey = String(depth)
        result.sessions.byDepth[dkey] = (result.sessions.byDepth[dkey] || 0) + 1
      }
    } else if (type === 'agent-preset/selected') {
      const p = data.agentPreset || '(none)'
      const key = `${file}|${p}`
      if (!seenSelected.has(key)) {
        seenSelected.add(key)
        result.preset.selected[p] = (result.preset.selected[p] || 0) + 1
      }
    } else if (type === 'tool/call') {
      const callId = data.callId
      if (callId !== undefined) {
        if (seenCall.has(callId)) continue
        seenCall.add(callId)
      }
      result.tools.calls += 1
      const name = String(data.name || '')
      if (name) result.tools.byName[name] = (result.tools.byName[name] || 0) + 1
      if (name.startsWith('kix_') || KIX_TOOLS.has(name)) result.tools.kixCalls += 1
    } else if (type === 'tool/result') {
      const message = data.message || {}
      const text = textOfMessage(data)
      if (!text || text.includes(SELF_MARK)) continue
      const isError = message.isError === true
      // 口径：只有 isError 的结果才算「拒绝」；正文引用只计入 mentions。
      if (text.includes(GUARD_DENY_MARK)) {
        result.guards.mentions += 1
        if (isError) result.guards.denials += 1
      }
      if (isError && text.includes(BUDGET_GATE_MARK)) result.budget.gateDenials += 1
    } else if (type === 'user/message') {
      // 子代理回流也算「正文提及」，不参与拒绝计数。
      const text = textOfMessage(data)
      if (text && !text.includes(SELF_MARK) && text.includes(GUARD_DENY_MARK)) result.guards.mentions += 1
    }
  }
}

// ── 日志维度（插件活动）────────────────────────────────────────────────────
let logText = ''
try {
  for (const name of fs.readdirSync(LOGS)) {
    if (!name.startsWith('desktop-next')) continue
    logText += fs.readFileSync(path.join(LOGS, name), 'utf8') + '\n'
  }
} catch { /* 无日志目录 */ }
// 日志双序列化（falsifier 实证）：同一事件在 .log（纯文本）与按日 .jsonl 各写一遍。
// 按时间戳去重，否则会被放大约 2%。
for (const line of logText.split('\n')) {
  if (!line.includes(BUDGET_PRUNE_MARK)) continue
  const at = /(\d{4}-\d{2}-\d{2}T[\d:.]+Z)/.exec(line)
  seenPruneAt.add(at ? at[1] : line.trim())
}
result.budget.prunes = seenPruneAt.size
result.sessions.measured = result.sessions.total > 0
result.guards.measured = result.sessions.measured
result.budget.measured = logText.length > 0

// 口径（三层，缺一层就会误判）：
//   mentionLines —— 日志里提到该插件的行数（含 .log 与按日 .jsonl 两种序列化；
//                   早期版本要求 `[name:` 前缀，JSONL 没有方括号 → 误报 0）
//   bannerLines  —— 其中只是挂载/禁用横幅的行（"已挂载"/"disabled"/"挂载"）
//   activeLines  —— 差值；只有它才有活动语义。挂载横幅人人都有，不能当活动。
const logLines = logText.split('\n')
for (const plugin of WATCHED_PLUGINS) {
  let mentionLines = 0
  let bannerLines = 0
  for (const line of logLines) {
    if (!line.includes(plugin)) continue
    mentionLines += 1
    if (/已挂载|disabled|(?<![未不])挂载/.test(line)) bannerLines += 1
  }
  // 插件 → 它能被观测到的工具名。kix-commands 提供的是 slash 命令，不产生工具调用，
  // 只能从会话里数（本脚本不做，标 n/a）。
  const TOOL_MAP = {
    'kix-probe': ['probe'],
    'kix-browser': ['browser'],
    'kix-mem': ['experience'],
    'kix-discipline': ['kix_discipline_spec'],
    'kix-focus': ['kix_capability_call', 'kix_capability_search', 'kix_tool_activate', 'kix_tool_deactivate'],
  }
  const names = TOOL_MAP[plugin] || []
  const toolCalls = names.reduce((sum, name) => sum + (result.tools.byName[name] || 0), 0)
  const activeLines = Math.max(0, mentionLines - bannerLines)
  // signal 只认工具调用：日志提及包含加载/配置行，无法证明「做过事」。
  // 这是本脚本刻意保守的地方——宁可标 ○（未观测），不把「加载过」说成「用过」。
  result.plugins[plugin] = { mentionLines, bannerLines, activeLines, toolCalls, signal: toolCalls > 0 }
}

// ── 输出 ───────────────────────────────────────────────────────────────────
if (process.argv.includes('--json')) {
  console.log(JSON.stringify(result, null, 2))
  process.exit(0)
}

const pct = (part, whole) => (whole > 0 ? ((part / whole) * 100).toFixed(2) + '%' : 'n/a')
console.log('== claims：kix 机制自身断言的唯一读数口径 ==')
console.log(`生成时间 ${result.generatedAt}（会话仍在追加：会话维度数字是此刻快照，不是稳定值） · DSH_HOME=${result.dshHome} · zstd=${result.zstd}`)
if (result.zstd === 'unavailable') console.log('⚠ 无法解压会话：会话维度已跳过（不是 0，是未测量）')
console.log('')
console.log('-- 会话 --')
console.log(`总数 ${result.sessions.total}${result.sessions.skipped ? `（跳过 ${result.sessions.skipped}）` : ''} · 按深度 ${JSON.stringify(result.sessions.byDepth)}`)
console.log('')
console.log('-- preset 归属（权威 = 运行期选择事件）--')
console.log(`selected: ${JSON.stringify(result.preset.selected)}`)
console.log(`header  : ${JSON.stringify(result.preset.header)}   ← 创建时值，不可用于结论`)
console.log('')
console.log('-- 工具面 --')
console.log(`工具调用 ${result.tools.calls} · kix 专属 ${result.tools.kixCalls} = ${pct(result.tools.kixCalls, result.tools.calls)}`)
console.log('')
console.log('-- 拦截（只计 isError=true）--')
console.log(`kix-guards deny ${result.guards.denials}（正文提及 ${result.guards.mentions}，不计入）`)
console.log(`kix-budget gate deny ${result.budget.gateDenials} · eager prune ${result.budget.prunes}`)
console.log('')
console.log('-- 插件活动（日志命中 / 工具调用）--')
for (const [plugin, stat] of Object.entries(result.plugins)) {
  const flag = stat.signal ? ' ' : '○'
  console.log(`${flag} ${plugin.padEnd(18)} 工具调用 ${String(stat.toolCalls).padStart(3)}  日志提及 ${String(stat.mentionLines).padStart(4)}（横幅 ${stat.bannerLines}）`)
}
console.log('')
console.log('○ = 无工具调用可观测（日志提及含加载/配置行，不能证明有活动；也不代表无价值——预防型机制可能只是没触发）')
