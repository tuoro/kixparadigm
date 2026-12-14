# kixparadigm

> **AI 自编排最小范式（认知层常驻）× 多智能体编排 × 编码 Agent 预设** — 一个仓库装下 kix 全家桶；在 DSH Desktop 插件市场填 GitHub 仓库地址即可安装。

[![CI](https://github.com/olicesx/kixparadigm/actions/workflows/ci.yml/badge.svg)](https://github.com/olicesx/kixparadigm/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

> **🌍 English:** [README.en.md](README.en.md) · **中文:** 本文件
>
> 本文档实践仓库自身的范式：**常驻最小、渐进披露、易变数字不双源维护** —— 版本史在 [CHANGELOG.md](CHANGELOG.md)，机制映射在 [dsh/preset-classic/DSH-ADAPTATION.md](dsh/preset-classic/DSH-ADAPTATION.md)（默认档根不部署该文件），细节不在此重复。

## 为什么

kix 范式与 DeepSeek Harness（DSH）**机制天然适配**：常驻认知 = preset persona、门禁 hooks = `tools/pre-execute` 插件、团队 Agent = subagent 分派、slash 命令 = DSH 原生命令。完整映射见 [DSH-ADAPTATION.md](dsh/preset-classic/DSH-ADAPTATION.md) 与 [DSH-FUSION-MATRIX.md](dsh/preset-classic/DSH-FUSION-MATRIX.md)。

## 安装（插件市场填 GitHub 仓库）

1. 打开 DSH Desktop 的插件页 →「添加插件」；
2. 粘贴本仓库的插件子目录地址：

```
https://github.com/tuoro/kixparadigm/tree/main/dsh-plugin
```

3. 点「安装」→「立即启用」，在新会话的模式选择器里选 `kixParadigm` 或 `kixParadigm 经典`，无需重启。

> 市场接受 `https://github.com/<owner>/<repo>` 与 `https://github.com/<owner>/<repo>/tree/<分支>/<子目录>` 两种地址（本插件在 `dsh-plugin/` 子目录）。
>
> 更新：市场按本仓库 `dsh-plugin/package.json` 的 `version` 判断是否有新版本（发版 = bump 该版本号后 push，无需 npm 发布）；安装/更新时仍会固定到当时解析到的 commit。市场默认关闭「自动检查更新」，可在插件页手动「检查更新」——只提醒，不自动安装。
> 支持版本：DSH `^0.2.2-rc.5 || ^0.3.0-rc.2`（0.2.2-rc.5 起的 0.2.x，或 0.3.0-rc.2 起的 0.3.x），DSH Desktop `2.0.28-next`（内置宿主 `0.3.0-rc.2`）e2e 18/18 通过；版本以 `dsh-plugin/package.json` 的 `engines` 为准。
>
> 命令行等价（可选）：`dsh plugin --profile web add "github:tuoro/kixparadigm#path:/dsh-plugin"`。
>
> 两个实测坑（2026-12-06，DSH 0.2.2-rc.5 + pnpm 11）：① CLI 直接贴 `/tree/main/dsh-plugin` 地址会被解析成**仓库根包** `kixparadigm`（带 postinstall，装出来不是插件）；必须用上面的 `#path:` 形态。② GitHub 来源在 pnpm 11 下会报 `ERR_PNPM_IGNORED_BUILDS`，需按报错把精确 key 以**对象形式**写进该 profile 的 `pnpm-workspace.yaml`（`allowBuilds: { "<包名@tarball URL>": true }`）再重试。市场入口会自行处理这两步，所以推荐用市场安装。
>
## 两个模式怎么选

默认 `kixparadigm` 是激励面（压缩思考锚点 + 效用准则 + 按需技能货架；无仪式流水线；agents/skills 货架经指针共享 classic（安装时物化））。`kixparadigm-classic` 是全文编曲配套（思考锚点全文 + kixpower 说明书 + agents/instructions）。复杂协作 / 研究范式仍可用 classic；默认档不再把核心哲学砍掉。选择器是任务属性，不是「半价 = 没有脑子」。

## 这是什么：两层 + 插件地板

下表是范式能力面。**默认激励面注入压缩思考锚点 + 效用准则**；编曲说明书与 agents 模板在 `kixparadigm-classic`。技能货架两边都按需加载。

| 层 | 组件 | 一句话 |
|----|------|--------|
| **认知层**（怎么思考） | 默认：压缩锚点+激励面；classic：全文 | 三通道交叉验证、阶段二相性、规则是负债、需求三检（不迎合用户）、写码前决策链 |
| **执行层**（怎么执行） | kixpower（说明书随 classic；成员档两边可激活） | 编曲模型：主模型自由挑成员（dev/qa/reviewer）+ Sprint 流程、DAG 拓扑、4 层 loop、四条不变量地板 |
| 机械门禁 | `kix-guards` · `kix-consistency` | commit 预算、feature branch、force push、危险 SQL、控制面保护（硬 deny 仅不可逆破坏）；preset 一致性写时拦截（防 zh/en 漂移） |
| 交接纪律 | `kix-orchestration` · `kix-discipline` | subagent 交接证据链校验；spec 契约 gate + 验证 gate |
| 聚焦 | `kix-focus` | 工具面 85→18 常驻裁剪 + 按需目录与代理执行——渐进披露的运行时形态 |
| 浏览器 | `kix-browser`（默认激励面常驻；classic 未挂载） | 原生 `browser{action}` 17 动作（open/snapshot/click/type/press/select/hover/导航/等待/截图/上传/多标签/弹窗）——playwright-core 直驱、CDP attach 接管真实浏览器（登录态保留）、会话跨调用持久；替代 MCP 五跳链路。死亡条款：连续一个月真实会话 <2 次则回退按需 |
| 成本路由 | `kix-cost` · `kix-route` | 子代理思考强度归一化；哨兵模型名 → 运行时可用路由 |
| 补足 | `kix-commands` · `kix-stalled` | `/kixpower-*` 原生命令；停滞 Sprint 检测（默认激励面已启用、candidate keep；classic yml 仍注释 = opt-in） |

默认激励面提供压缩思考锚点 + 效用准则 + 按需技能 + probe/settle/experience。classic 另提供全文编曲说明书、agents 模板与 instructions。清单以各目录为准。各插件机制与版本演进见 [DSH-ADAPTATION.md](dsh/preset-classic/DSH-ADAPTATION.md) 与 [CHANGELOG.md](CHANGELOG.md)。

## 仓库结构

```
kixparadigm/
├── dsh-plugin/        ← 插件包（市场安装入口；dist/ 随仓库提交，装时零构建）
├── dsh-plugin-dev/    ← 构建与测试工具（不随包分发）
├── dsh/preset/        ← 默认激励面事实源：persona/插件；适配文档在 classic
├── en/                ← 英文版（插件包镜像 + 英文 preset）
├── agents/ prompts/ skills/ memories/ instructions/   ← preset 资源（角色 body、/kixpower-* 命令、技能货架、方法论记忆）
├── bin/ scripts/      ← CLI 与安装/验证/一致性守护脚本（开发通道）
└── CHANGELOG.md
```

> **唯一事实源约定**：`dsh/preset/` 是事实源，`~/.dsh/.agent-presets/kixparadigm/` 只是安装副本（维护 = 改 preset 后跑 `scripts/sync-dsh-preset.ps1 -Force`）；DSH 0.2.0+ 还会从同一份源物化 `~/.dsh/profiles/kix-presets/<id>/`——0.2.0 的 preset 正文必须落在 profiles 树内的真实目录，否则宿主只为 profiles 树内的导入者装 `@deepseek-ai/*` 解析拦截层，正文会被静默禁用（见 [dsh/README-DSH.md](dsh/README-DSH.md)）。根目录 `skills/` 等是 preset 资源目录（`dsh/preset/` 内有指向副本），两处刻意不同，不互相覆盖。

## 开发与验证

```bash
npm test                                    # 一致性守护 + 全插件回归（计数由测试输出自报，不在本文档维护）
node scripts/check-dsh-consistency.cjs      # persona 预算/分发镜像/双语一致性守护
node dsh-plugin-dev/test/e2e/run.mjs <运行时目录>   # 真实宿主安装 + 场景回归（用法见 dsh-plugin-dev/test/e2e/run.mjs）
```

## License

[MIT](LICENSE) © 2026 kixparadigm contributors
