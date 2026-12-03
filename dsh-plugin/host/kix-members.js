// kix-members — 子代理成员的 persona 与工具面（替代 tool-subagent 行的 persona/toolFilter）。
//
// DSH 0.2.1 起 tool-subagent 拒绝 persona / toolFilter。宿主提供的 per-agent
// 初始化点是 agent/created：串行、被 await，所有监听器结束前子代理的首个输入
// 被扣住。这里在子代理自己的 scope 里登记 persona 段与工具限制——与宿主恢复
// 历史 descriptor 时做的登记同形（dsh-subagent applyChildOverrides），随子代理
// 释放。冷恢复同样触发 agent/created，因此续话的子代理保持原角色。
//
// 工具限制只是收窄「看得见」的面；真正的编排拒绝仍由 kix-cost 的 tools.guard
// 与宿主 maxDepth 承担。

'use strict'

const fs = require('node:fs')
const path = require('node:path')
const { listTools } = require('./compat.js')
const { tierOf, depthOf } = require('./tiers.js')

const PERSONA_PREFIX_SECTION = 'deployment:persona-prefix'

/** 只保留该子代理当前真的能看到的名字：0.2.2 的 restrict 对未知名字抛错。 */
function visibleNames(tools, agent, names) {
  const visible = new Set(listTools(tools, agent).map((tool) => tool.name))
  return names.filter((name) => visible.has(name))
}

/** 该档子代理的 restrict 参数；无需裁剪 → undefined。 */
function restrictionFor(tools, agent, tier) {
  if (tier.allow) return { allow: visibleNames(tools, agent, tier.allow) }
  if (!tier.deny) return undefined
  // depth-1 可经 kix_capability_call 派 lite 取证，因此代理入口保留；
  // 直呼 subagent_lite 在 lite 被激活后仍可见，由 guard 判深度。
  const deny = visibleNames(tools, agent, tier.deny)
  return deny.length > 0 ? { deny } : undefined
}

// ── Dev 权威字段保护（Copilot block-dev-authority-edit.ps1 的有界移植）────────
// 原 hook 保护「能证明 L2/QA 已完成」的字段，并禁止 Dev 整文件覆盖 progress.md。
// DSH 侧在 tools/pre-execute（waterfall，可 deny）做同一判定：
//   - 只对 subagent_dev 档生效（qa/reviewer 由工具面 deny edit/write，根会话/Producer 不动）；
//   - `write` 命中 progress.md → 拒绝整文件写；
//   - `edit` 的新内容命中权威字段 → 拒绝。
// 诚实边界：bash/pwsh 内写文件无法归因（Copilot 侧用终端命令检测补，误报高，DSH 不接），
// 所以这是「工具面 deny + 提醒」强度，不是全闭环。
const AUTHORITY_FIELDS = [
  'l2_verification_passed', 'l2_verification_status', 'l2_verified_sha',
  'l2_gate_manifest_sha256', 'l2_stash_refs',
  'qa_started_sha', 'qa_verified_sha', 'qa_gate_manifest_sha256', 'qa_test_changes',
  'ci_pending',
]
const AUTHORITY_PATTERN = new RegExp(`(?:^|[^\\w])(?:${AUTHORITY_FIELDS.join('|')})\\s*:`, 'im')
const PROTECTED_FILE = /(^|[\\/])progress\.md$/i

function parseExecArgs(exec) {
  let args = exec && (exec.arguments ?? exec.args)
  if (typeof args === 'string') {
    try { args = JSON.parse(args) } catch { args = undefined }
  }
  return args && typeof args === 'object' ? args : undefined
}

function targetFileOf(exec, args) {
  const raw = args.file_path ?? args.path ?? args.file ?? args.target
  if (typeof raw !== 'string' || raw === '') return undefined
  try {
    const cwd = exec && exec.agent && exec.agent.session && exec.agent.session.header
      && exec.agent.session.header.cwd
    return typeof cwd === 'string' && cwd !== '' ? path.resolve(cwd, raw) : path.resolve(raw)
  } catch { return raw }
}

/** 返回 deny reason；无命中返回 undefined（fail-open：解析失败不拦）。 */
function authorityGuard(exec) {
  const agent = exec && exec.agent
  const tier = agent === undefined ? undefined : tierOf(agent)
  if (tier === undefined || tier.name !== 'subagent_dev') return undefined
  const name = String(exec && exec.name || '')
  if (name !== 'write' && name !== 'edit') return undefined
  const args = parseExecArgs(exec)
  if (args === undefined) return undefined
  const file = targetFileOf(exec, args)
  if (file === undefined || !PROTECTED_FILE.test(file)) return undefined
  if (name === 'write') {
    return 'DEV AUTHORITY: Dev 不得整体创建/覆盖 progress.md；请改为局部任务状态编辑，权威 L2/QA 字段由 Orchestrator 写入。'
  }
  const pieces = [args.new_string, args.new_str, args.newText, args.replacement, args.content, args.text]
    .filter((value) => typeof value === 'string')
  if (pieces.some((value) => AUTHORITY_PATTERN.test(value))) {
    return `DEV AUTHORITY: Dev 不得写入权威 L2/QA 字段（${AUTHORITY_FIELDS.join(' / ')}）；请由 Orchestrator/QA 记录验证结果。`
  }
  return undefined
}

module.exports = {
  name: 'kix-members',
  inject: ['tools'],
  apply(ctx, config) {
    const personas = (config && config.personas) || {}
    ctx.on('tools/pre-execute', async (exec, next) => {
      const reason = authorityGuard(exec)
      if (reason !== undefined) return { kind: 'deny', reason }
      return next()
    })
    ctx.on('agent/created', async ({ agent }) => {
      if (depthOf(agent) < 1) return
      const tier = tierOf(agent)
      if (tier === undefined || tier.inherits) return
      const tools = agent.ctx.get('tools')
      const prompt = agent.ctx.get('systemPrompt')
      const persona = personas[tier.name]
      if (typeof persona === 'string' && persona !== '' && prompt !== undefined) {
        prompt.section({
          name: PERSONA_PREFIX_SECTION,
          order: prompt.getSectionOrder('DEPLOYMENT_PERSONA_PREFIX'),
          text: persona,
        })
      }
      const restriction = tools === undefined ? undefined : restrictionFor(tools, agent, tier)
      if (restriction !== undefined) tools.restrict(restriction)
    })
  },
}

module.exports.__internals = { restrictionFor, visibleNames, authorityGuard, AUTHORITY_FIELDS, PERSONA_PREFIX_SECTION }
