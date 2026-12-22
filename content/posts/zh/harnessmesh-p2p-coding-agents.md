---
{
  "slug": "harnessmesh-p2p-coding-agents",
  "title": "HarnessMesh：让编码 Agent 跨电脑点对点协作",
  "date": "2026-12-17",
  "topic": "开发工具",
  "featured": true,
  "summary": "一个用 Rust 编写的编码 Agent 点对点网络：无需中心服务器，通过局域网或 Tailscale 发现节点，借助 MCP 与 ACP 跨机委派任务并按请求 ID 恢复结果。",
  "sources": [
    {
      "url": "https://github.com/jackie-cqz/HarnessMesh",
      "label": "HarnessMesh"
    },
    {
      "url": "https://github.com/jackie-cqz/HarnessMesh/tree/bc73017dc527460c33e712d5223baec63a88a7b5",
      "label": "Commit bc73017"
    }
  ]
}
---

在多台电脑之间使用编码 Agent 时，边界感很快就会暴露出来。比如你在 Mac 上用 Pi 写代码，但测试需要一台装有特定 Windows SDK 的工作站；又或者你刚在 DeepSeek Harness 里排查完一个故障，想让另一个 Agent 顺着那段上下文继续追问，却不想把整段聊天记录复制到新窗口里。

[HarnessMesh](https://github.com/jackie-cqz/HarnessMesh) 就是我针对这个问题用 Rust 写的点对点网络。它把节点发现、任务委派与结果取回封装成标准的 [MCP](https://modelcontextprotocol.io/) 工具，接入你现有的编码客户端；每台电脑独立掌管自己的项目、凭证和权限，节点之间可以通过局域网或 Tailscale 直连，不需要中心服务器。

## 为什么编码 Agent 容易被困在一台机器上

大多数 Agent 工具默认模型客户端、代码仓库和构建工具链都在同一台宿主机上。一旦要把活交给另一台机器，通常就得推临时分支、手动开 SSH，或者来回粘贴日志。

HarnessMesh 把每台电脑视为运行本地守护进程（`hmesh daemon ensure --init`）的独立节点。只负责派发任务的客户端只需要接入 MCP；接收端则由机主显式决定暴露哪些项目、测试配方或实时会话。

```text
Mac (Codex / Pi)
  -> MCP 工具 (mesh_route / mesh_send / mesh_submit_task)
  -> 本地 hmesh 守护进程
  -> 局域网或 Tailscale 上的双向 TLS（证书固定）
  -> 远端 hmesh 守护进程 (Windows / Linux)
  -> ACP 适配器、隔离 Git worktree 或共享原生窗口
```

## 任务在网络中流转的三种方式

并非每一次跨机请求都需要完整的仓库写权限。HarnessMesh 把任务委派拆成三条路径，让接收端可以按场景收紧权限：

| 使用目的 | 接收端执行载体 | 主要入口 |
| --- | --- | --- |
| 沿着已有对话继续追问 | 经过验证并共享的 Pi 或 DeepSeek Harness 窗口（远端轮次默认禁用工具） | Pi `/mesh` 命令或 `mesh_live_session` |
| 读代码、改文件或继续已授权会话 | 通过 [ACP](https://agentclientprotocol.com/) 运行的托管 Agent，遵循接收端项目权限 | `mesh_list_agents`、`mesh_send`、`mesh_wait` |
| 在特定环境下验证精确版本 | 注册好的固定测试配方，在隔离的 Git worktree 中执行 | `mesh_find_candidates`、`mesh_preflight_task`、`mesh_submit_task` |

接收端还可以单独验证并启用 Pi 后台 worker。这里有一条刻意的护栏：如果某个共享窗口离线，HarnessMesh 绝不会把请求静默转发给后台 worker，或者另一个碰巧同名的窗口。

## 配对、权限边界与双向 TLS

连接两台电脑时，设备身份与执行权限是严格分离的。配对只用来确认「对方是谁」，不会自动授予运行工具、读取会话或拉取 diff 的权限。

- **网络模式**：节点可以通过局域网或现有 VPN 接收任务（`hmesh setup --full --network direct`），接入已登录的 Tailscale 网络（`hmesh setup --full --network tailscale`），或仅作为发送端参与（`hmesh setup --mcp-only`）。
- **带外校验配对**：接收端运行 `hmesh pair show` 生成配对码，发送端执行 `hmesh pair request --code`，接收端独立核对发送端的 `node show` 指纹后，再通过 `hmesh inbox approve pair:REQUEST_ID --expect-fingerprint FINGERPRINT` 批准。
- **双向 TLS**：节点之间采用证书固定的 mTLS 通信；在无法直连的网络环境下，也支持自托管中继。
- **细粒度授权**：配对完成后，双方分别开启发现（`hmesh native discovery PEER_ID enable`）、配置 profile 作用域（`hmesh native scope PROFILE_ID cross-computer --discoverable`），并由接收端决定是否对入站任务开启人工确认（`hmesh peers access PEER_ID confirm`）。

## 把 Mac 上未提交的改动交给 Windows 跑测试

HarnessMesh 最核心的落地场景之一，是把 Mac 上还没提交的本地改动交给装有 Windows SDK 的机器跑测试，再把报告取回来。

:::steps
发现候选与路由预览
在 Mac 侧通过 `mesh_find_candidates` 或 `mesh_route` 按项目、操作系统、SDK 与 Git commit 筛选执行端。`mesh_route` 默认先做预览，多个目标同等匹配时会请用户选择。
---
在隔离 worktree 中执行
提交前先核对选中的文件清单和补丁摘要。Windows 接收端在隔离的 Git worktree 中应用获批改动，并运行本地注册好的固定测试配方。
---
校验结果与按需拉回改动
用 `mesh_verify_task` 检查执行结果，用 `mesh_get_artifacts` 拉取已授权的测试报告。若执行端产生了工作区修改，`hmesh workspace pull` 会先展示与获批输入的 diff 预览，并需要本地机主确认及有效的 `task.diff` 授权后才会应用。
:::

对于异步任务，原生 profile 可以通过 `mesh_events` 订阅状态变更，断线重连后则用 `hmesh events --as codex list` 补齐未读通知；节点在线状态与能力变化也可以通过 `mesh_watch` 或 `hmesh agent-network watch` 动态追踪。

## 直接向已打开的会话追问

很多时候，最关键的排错上下文已经躺在另一台电脑打开的 Pi 或 DeepSeek Harness 窗口里。加载原生宿主插件后，接收端可以验证某一个具体窗口，并把它定向共享给指定的来源机器与 Agent profile；返回回复正文同样需要宿主端和共享配置双方授权。

在已注册的 Pi 会话中，向共享窗口追问只需要三条命令：

```text
/mesh find <target-node-uuid>
/mesh send 1 What did the last three failing tests have in common?
/mesh get <target-node-uuid> <request-uuid>
```

检索出来的选择项会在 60 秒后过期，避免旧序号误发到其他窗口。默认采用按需取回结果，不会自动唤醒原会话触发额外模型调用，除非机主主动开启通知或唤醒投递。Codex 等 MCP 客户端也可以通过 `mesh_live_session` 完成同样的 `find` / `send` / `get` 流程。

## 已接入的 Agent 与断线恢复

HarnessMesh 内置了 12 份集成清单（`hmesh --json integrations list`），运行 `hmesh --json integrations probe pi` 可以检查本机可用能力以及缺失的前置条件。

| 产品 | 托管 ACP 接收端 | 发送端 MCP 配置 | 共享原生窗口 |
| --- | --- | --- | --- |
| Pi | `pi-acp` | 预览并应用 | Pi 扩展 |
| DeepSeek Harness | `dsh --profile acp` | Web profile 补丁 | DSH Web 插件 |
| Codex | `codex-acp` | 预览并应用 | — |
| Claude Code | `claude-agent-acp` | 预览并应用 | — |
| OpenCode | `opencode acp` | 预览并应用 | — |
| Hermes、Kimi Code、MiniMax Code | `hermes` / `kimi` / `mcode acp` | 手动导入 | — |
| ZCode、TRAE、Qoder、WorkBuddy | — | 手动导入 | — |

跨机协作难免遇到网络抖动，因此恢复机制完全围绕请求 ID 设计：断线后发送端应先查原始请求（`hmesh request show REQUEST_ID --include-result`、`mesh_get_request`、`mesh_wait` 或 `/mesh get`），而不是换一个新 ID 重新发送导致同一份任务重复执行。

如果需要观察各台机器上的进度，运行 `hmesh panel` 会启动一个只读监控面板，按 **Current work**、**Recent results** 与 **Delegations** 展示任务状态，并在遵循隐私权限的前提下汇总 token、缓存读写与开销回执；关闭面板不会影响后台任务继续运行。

## 当前状态与后续方向

HarnessMesh 目前仍处于实验阶段，我在仓库里尽量把「已经自动化验证的」和「仍需实机验证的」区分清楚。CI 覆盖 Linux、macOS 与 Windows，使用临时节点与 fixture 验证核心路径而不产生付费模型调用：

```sh
cargo test --locked --workspace
cargo build --locked -p hmesh-cli -p hmesh-fixture
node scripts/live-sessions-smoke.mjs
node scripts/live-recovery-smoke.mjs
node scripts/management-smoke.mjs
node scripts/monitor-smoke.mjs
```

原生窗口投递路径已经在单台 Mac 的隔离节点上配合 Pi 1.4.0 和 DeepSeek Harness Web 0.2.2-rc.5 跑通，这条路径的 Mac 到 Windows 物理双机实测还在待办清单里。接下来我会继续打磨跨机自动路由、工作区改动回传，以及随着 ACP / MCP 生态演进带来的多 Agent 协作体验。

本文介绍的实现对应 [HarnessMesh](https://github.com/jackie-cqz/HarnessMesh) 的 [commit bc73017](https://github.com/jackie-cqz/HarnessMesh/tree/bc73017dc527460c33e712d5223baec63a88a7b5)。
