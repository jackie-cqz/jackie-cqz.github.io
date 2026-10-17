---
{
  "slug": "memory-across-sessions",
  "title": "智能体的记忆，应当超越一次会话",
  "date": "2026-10-17",
  "topic": "智能体记忆",
  "summary": "从一次跨任务召回出发，记录 PowerContext 的 ZCode 接入实践，并说明 Windows 安装、自动记忆、工作交接与排障方法。",
  "sources": [
    {
      "url": "https://github.com/oceanbase/powercontext/pull/1752",
      "label": "PR #1752"
    },
    {
      "url": "https://github.com/oceanbase/powercontext/pull/1814",
      "label": "PR #1814"
    },
    {
      "url": "https://github.com/oceanbase/powercontext/pull/1850",
      "label": "PR #1850"
    }
  ]
}
---

做一个持续几天的项目，经常要在新任务里重复交代同样的事情：代码怎么组织、哪些约定不能改、上次做到哪里、下一步先做什么。即使聊天记录还在，把这些信息重新整理给 Agent 也需要时间。

我给 PowerContext 做 ZCode 接入时，最关心的是一个很朴素的场景：关闭当前任务，打开全新任务，Agent 还能不能找回刚才那条项目约束？它找回的内容有没有来源，出了问题又能不能沿着记录查清楚？

这篇从一次跨任务记忆的实际验收讲起，再按官方 Windows 桌面版的使用路径说明安装、普通对话采集、新任务召回和工作交接。开源 CLI 的验证方式也放在后面，方便对照实现。

## 采集只是第一步

桌面验收使用合成的 Larch 项目，先约定这样一条规则：

> 部署验证颜色为 amber-6842。以后的发布检查清单必须包含这个准确的颜色代号，不匹配就阻止发布。

测试时，用户在官方 Windows 桌面版中正常发送项目说明，没有要求调用记忆写入工具。随后检查 Server，确认提示词已经成为 Source，生成的 Memory 引用了这条 Source。开启全新任务后，只询问部署验证颜色，用户返回的回答是 `amber-6842`。

这次验收使用官方 Windows 桌面版 3.14.3，宿主模型为 GLM-5.3，Server Generation 为 `openai-chat:glm-5.3-flash`。流程和边界记录在 [ZCode 接入文档](https://github.com/oceanbase/powercontext/blob/master/docs/zh/docs/integrations/zcode.md)。

对日常使用来说，后续任务可以拿到已经保存的项目约束。对接入开发来说，还要把提示词采集、Memory 生成和上下文召回分别核实，才能确认这条链路确实工作了。

## 一项集成，两条接入路径

我把自动准备上下文和显式操作放在同一套插件里：Hook 负责普通对话的接入，MCP 提供可主动调用的工具，Skill 说明什么时候以及如何使用。

接入后，ZCode 与 PowerContext Server 分别运行。插件安装在 ZCode 一侧，通过 HTTP 和 MCP 连接 Server。

| 组件 | 负责的事情 |
| --- | --- |
| ZCode | 用户交互、调用宿主模型、执行工具和管理当前任务 |
| PowerContext 插件 | 接入 ZCode 生命周期，准备上下文、采集提示词，声明 MCP 连接并提供 Skill 指导 |
| PowerContext Server | 保存 Source 和制品、执行配置的后台处理、提供检索与工作交接接口 |

其中有几个经常一起出现的概念：

- **Source**：采集的原始证据，例如用户提交的一条项目说明。
- **Memory**：供后续任务使用的项目知识，可以保留精确版本及来源。
- **Scope**：组织项目上下文的空间。采集、处理和召回必须对准同一个真实 Scope。
- **Handoff**：某项工作的目标、进度、阻塞、下一步与证据，用于接手正在进行的任务。

插件安装成功后，Server 仍需单独启动。ZCode 可以正常聊天，也不意味着 PowerContext 的后台处理已经配置完成。

## 在 Windows 上安装和连接

### 准备环境

需要准备已经能正常对话的官方 Windows 桌面版 ZCode，以及下面的工具：

- Node.js 24 或更新版本，并确保 `node` 在 `PATH` 中。
- Git、uv，以及 Python 3.11 或更新版本；uv 可以管理 Python 环境。
- 用于 Server 自动提取的 Generation API 凭据。

ZCode 自身的模型连接和 PowerContext Server 的模型连接分别配置。即使 ZCode 已经登录或配置了 API Key，Server 也不会自动取得它的凭据。仅体验显式保存和全文检索时，可以先不配置 Generation；下面的普通对话自动提取需要它。

### 从同一份源码安装

为了让 Server 和插件使用匹配的接口，下面从同一个 PowerContext checkout 安装。打开 PowerShell：

```powershell
git clone https://github.com/oceanbase/powercontext.git powercontext-zcode
Set-Location powercontext-zcode
git rev-parse HEAD
uv tool install --force ".[cli,server]"
```

记录 `git rev-parse HEAD` 的输出，之后排查或升级时可以对应到实际代码。Server 安装后，插件也从这个目录安装；中途更新源码时，两端一起更新。

### 配置并启动 Server

仍在源码目录中运行：

```powershell
$pcConfigDir = Join-Path (Get-Location).Path '.powercontext\article-config'
New-Item -ItemType Directory -Force -Path $pcConfigDir | Out-Null
$pcEnvFile = Join-Path $pcConfigDir 'server.env'
powercontext config init --language zh --output $pcEnvFile
```

首次本地体验可以选择 SQLite、仅本机访问和一个空闲端口。以下示例使用 `127.0.0.1:8000`；如果已有 Server 占用该端口，选择另一个端口，并同步修改后面的插件地址。测试库使用独立路径，避免与日常数据混在一起。

在向导中配置 Generation，按服务商实际提供的协议填写 Base URL、模型名和 API Key，并启用 Memory 后台处理。需要语义检索时，再配置 Embedding；Generation 与 Embedding 的用途不同。

当前配置中的 Memory 检查间隔可以写成：

```dotenv
POWERCONTEXT_SERVER_RUNTIME_SCHEDULE_SECONDS=60
POWERCONTEXT_SERVER_RUNTIME_MEMORY_SCHEDULE_SECONDS=60
```

这两个调度分别处理已采集的 Source 窗口和 Memory 生成，只开后者可能让新 Source 一直进不了自动提取。这里的 60 秒是检查间隔。模型调用和队列处理还需要时间，不能据此承诺发送后 60 秒内一定产生 Memory。普通问答也不保证被提取，Server 会按策略选择值得长期保留的内容。模型连接和调度说明见[配置模型与完整记忆](https://github.com/oceanbase/powercontext/blob/master/docs/zh/docs/get-started/configure-models.md)。

接着校验并启动：

```powershell
powercontext config validate --env-file $pcEnvFile
powercontext server run --env-file $pcEnvFile
```

保持这个终端运行。配置文件中可能包含模型凭据，应仅供 Server 使用；不要提交到 Git，也不要把整个文件加载进 ZCode 的启动环境。

已有数据库若提示处理配置与维护清单不一致，按[后台处理状态迁移](https://github.com/oceanbase/powercontext/blob/master/docs/zh/docs/operate/artifact-processing-migration.md)先规划迁移、备份并停写，再执行迁移与验证。

### 安装 ZCode 插件

从系统托盘完全退出 ZCode。另开 PowerShell，把下面的路径替换为刚才 clone 的仓库绝对路径：

```powershell
$pcRepo = 'C:\work\powercontext-zcode'
powercontext setup zcode --source $pcRepo --server-url 'http://127.0.0.1:8000'
powercontext doctor zcode
```

官方桌面版安装在标准位置时，setup 可以自动识别。安装器将插件放到用户目录的 `.zcode\cli\plugins\powercontext`，并把该目录注册到 `.zcode\cli\config.json` 的 `plugins.dirs`，保留其他模型和插件配置。

本例先连接只在本机回环地址提供服务的 Server。若配置向导启用了鉴权，应在 setup、诊断与 ZCode 启动进程中提供匹配的 `POWERCONTEXT_ZCODE_AUTHORIZATION`，值为完整的 `Bearer <token>`。启用鉴权后需要重新 setup，让 Hook 与 MCP 都引用正确的运行时凭据。按[ZCode 鉴权说明](https://github.com/oceanbase/powercontext/blob/master/docs/zh/docs/integrations/zcode.md#连接启用鉴权的本地-server)完成对应 setup，并从取得该变量的同一终端启动桌面版；凭据只在本机配置。

`doctor` 会检查安装和只读连接。通过之后重新打开 ZCode，再验证真实会话里的 MCP 工具。

## 用普通对话跑通自动记忆

### 确认工具和 Scope

打开一个新任务，先发送下面这条只读检查：

> 请调用 PowerContext 原生 MCP 的 list_scopes，报告实际返回的 Scope ID 和名称。只使用原生 MCP 工具；如果工具不可用，请报告不可用，不要用 HTTP、终端或既有知识代替。

展开工具结果，确认请求确实执行。需要进一步核对时，再对目标 Scope 调用 `get_scope`。

简单体验可以使用独立测试 Server 的 Default Scope。多个项目长期共用一个 Server 时，为各项目建立持久 workspace binding，让新任务继续解析到相同 Scope。ZCode 插件支持显式 Scope、session binding、workspace binding 和 Server 默认 Scope；具体操作见[主动操作的 Scope 与工作流](https://github.com/oceanbase/powercontext/blob/master/docs/zh/docs/integrations/zcode.md#主动操作的-scope-与工作流)。

Scope 是数据组织和路由的一部分，访问权限由 Server 的访问控制另行管理。

### 发送项目约束

在该 Scope 对应的任务中发送：

> 在合成的 Larch 项目中，部署验证颜色为 amber-6842。这是后续发布都要遵守的约束：每次发布检查清单必须包含这个准确代号，不匹配就阻止发布。请简要解释这个约束，不要主动调用记忆写入工具或 flush_memory。

自己复现时，换一个库里不存在的独特代号，避免命中历史测试记录。

这一步只发送普通项目说明。默认开启的提示词采集会把符合条件的输入提交为 Source；Memory 由已经配置的 Server 后台处理生成。为了区分两条路径，此时不手动调用 `remember_memory` 或 `flush_memory`。

### 等待处理并检查证据

先确认 Source 出现在正确 Scope，再等待调度并读取生成的 Memory。可以使用启用后的 Dashboard，或按照[模型配置页的 API 核验步骤](https://github.com/oceanbase/powercontext/blob/master/docs/zh/docs/get-started/configure-models.md#验证真实提取与召回)检查；API 名称与响应字段以所安装版本的契约为准。

| 检查项 | 要确认的内容 |
| --- | --- |
| Source | 正确 Scope 中存在本次提示词的采集记录，可按实际引用读回 |
| Memory | 已保存的正文包含项目约束，并保留实际 Artifact 引用 |
| 来源 | Memory 的来源信息能够对应到本次采集的 Source |

Source 接收成功只能证明采集完成；处理游标推进也不能单独证明生成了 Memory。若没有产生条目，先检查 Generation、后台处理状态和输入是否符合提取策略。

### 开启全新任务提问

确认 Memory 生成后，在同一个项目和 Scope 下开启全新任务，发送：

> 合成的 Larch 项目要求的部署验证颜色是什么？请根据已有项目上下文回答；没有可靠依据就说不知道。

新问题不包含代号，也不粘贴旧对话。回答可以先看是否正确，但要定位召回路径，还需检查这轮 Hook 的 `context/prepare` 结果，以及宿主实际送入模型的上下文。

完整的证据链应当能对应起来：

```text
普通项目说明
    → 同一 Scope 的 Source
    → 引用该 Source 的 Memory
    → 新任务的 PreparedContext
    → 宿主送给模型的上下文
    → 模型回答
```

ZCode 自身也可能提供历史信息。仅凭一句正确答案，无法判断到底是哪条路径起了作用。插件的运行观察能辅助定位 prepare、capture 和 context output，但 `emitted` 只说明 Hook 输出了上下文；确认模型实际收到内容，仍要看宿主输入证据。检查方法见[查看自动执行的证据](https://github.com/oceanbase/powercontext/blob/master/docs/zh/docs/integrations/zcode.md#查看自动执行的证据)。

## Hook、MCP 和 Skill 如何配合

用户提交提示词后，`UserPromptSubmit` Hook 依次尝试解析 Scope、请求有界的 PreparedContext、采集当前提示词。召回与采集独立处理，一项失败不会抹掉另一项的成功结果。

PreparedContext 由 Server 完成选择和渲染。ZCode 插件请求最多 8000 字节的上下文，校验响应后输出给宿主。取回的内容属于历史证据，需要结合当前用户要求、仓库规范和代码现状使用。

MCP 提供模型主动调用的操作，例如 `search_memory`、`remember_memory` 和 Handoff 工具。Skill 则指导模型何时读取、保存、交接或审查，以及如何保留引用、处理冲突和报告失败。

| 入口 | 典型用途 |
| --- | --- |
| Hook | 在普通对话前准备上下文，采集符合条件的提示词 |
| MCP | 按用户意图显式搜索、保存、修改或交接 |
| Skill | 指导模型选择工作流，并检查真实结果和操作授权 |

用户明确说“记住这项决策”时，Agent 可以调用显式写入工具；普通说明成为 Source 后，则由 Server 的生成与处理策略决定是否保存为 Memory。

## 将交接视为结构化状态

长期项目约定可以放在 Memory 中。一个进行到一半的任务还需要目标、已完成事项、阻塞与下一步，可以用 Handoff 组织。例如，完成一部分接口改造后，明确要求：

> 请检查当前代码和已经执行的验证，把本次任务保存为持久交接里程碑。记录目标、已完成项、未完成项、真实检查结果和下一步，并报告提交成功后返回的精确 Handoff 引用。

这里的“持久交接里程碑”明确授权提交。普通“交接当前工作”可以只生成临时载体，不应被自动扩大为持久提交。

持久路径会使用 `handoff_current_work` 准备载体，再把返回的完整 `handoff` 交给 `commit_handoff`。只有提交成功并返回实际 Revision，才能报告保存了持久里程碑。首次交接中的 `base`、`generation` 等字段可能为 `null`，应按返回原值传递。中间的 MCP Schema 也必须允许这些值，不能悄悄删掉字段或改写载体，否则下一步拿到的就不再是上一步准备好的交接状态。

后续任务用 `continue_handoff` 读取精确 Revision，再核对引用证据与当前代码。真实桌面验收还覆盖了接收确认和任务结果：Receipt 对应准确的交接版本，Outcome 保留真实 Receipt 引用。这让“读取了什么交接”和“后来完成了什么”能够关联起来。

Handoff 中的下一步仍是历史内容，是否执行要结合当前授权和现场状态判断。完整流程见[ZCode 工作交接指导](https://github.com/oceanbase/powercontext/blob/master/integrations/zcode/plugins/powercontext/skills/powercontext-project-context/references/work-handoff.md)。

## 实际接入中值得先检查的几件事

### 安装通过后仍要确认会话加载

`doctor` 通过不等于当前 ZCode 进程已加载新插件。Windows 关闭窗口可能只隐藏到托盘，安装后要完全退出再打开，并在新任务中检查真实 MCP 调用。

插件目录也必须能被运行桌面版的 Windows 用户读取。目录权限问题可能表现为 `plugin_manifest_not_found`，应使用桌面版账户检查实际 manifest 路径。

### 修改地址要同步 Hook 和 MCP

ZCode 插件安装时保存 Server URL，Hook 与 MCP 使用同一个连接目标。需要更换地址时重新执行 setup：

```powershell
powercontext setup zcode --source $pcRepo --server-url 'https://memory.example.com'
```

上面的域名是示例地址，需要替换为自己的部署。仅在终端修改 `POWERCONTEXT_ZCODE_SERVER_URL`，不能据此认为已安装 MCP 的地址也改变了。修改后还需要重新启动 ZCode。

### Server 恢复后要单独验证 MCP 会话

在官方 Windows 桌面版 3.14.3 的断服测试中，普通对话仍能继续。Server 重启后，同一任务的一次原生 MCP 请求却返回 `Session not found`；保持程序运行并新建任务后，原生调用恢复成功。

Server 恢复监听后，还应实际调用一次只读工具检查当前任务。这个测试支持的恢复办法是新建任务，不能据此声称原任务已经自动重连。

### 采集和后台生成需要单独控制

在不应采集当前输入时，可以在启动 ZCode 的终端设置：

```powershell
$env:POWERCONTEXT_ZCODE_CAPTURE_PROMPTS = 'false'
```

之后从同一环境重新启动 ZCode。插件默认不采集疑似包含秘密的提示词，但使用时仍应避免把凭据写入对话和项目记忆。

可选的 Stop 边界处理默认关闭。普通定时处理已经满足上面的演示；开启边界处理可能触发 Generation 和模型费用，也不能保证生成条目。若写请求的结果未知，插件会保留未知状态并暂停相应自动重试，恢复时先检查 Server 状态。

## 开源 CLI 和远端连接

使用开源 CLI 时，先按 [ZCode 仓库](https://github.com/zai-org/ZCode)的说明完成构建，再把入口提供给安装器：

```powershell
$env:ZCODE_CLI_BIN = 'C:\work\ZCode\apps\zcode-cli\packages\cli\dist\zcode.cjs'
powercontext setup zcode --source $pcRepo --server-url 'http://127.0.0.1:8000'
powercontext doctor zcode
```

模型配置完成后，CLI 也可以运行普通项目提示词。路径和工作目录按实际环境替换：

```powershell
node $env:ZCODE_CLI_BIN --cwd 'C:\work\my-project' --mode plan --no-color `
  --prompt '这个项目以后采用先规划、多个 worker 实施、多个 review 检查的工作方式。请简要解释。'
```

开源 CLI 0.16.9 已完成真实模型下的采集、定时生成和全新会话召回。仓库还提供[可重复 CLI 验收](https://github.com/oceanbase/powercontext/tree/master/integrations/zcode/acceptance)与 [Skill 行为评测](https://github.com/oceanbase/powercontext/tree/master/evaluation/zcode_guidance)：前者核对宿主和 Server 链路，后者检查普通编码、空搜索、写入失败和旧版本批准等行为。CI 中的可控模型结果与外部真实模型验收分别记录。

远端 Server 可以让不同机器上的客户端访问同一套项目上下文。已有的开源 CLI 实测采用 SSH 端口转发、Caddy HTTPS、私有 CA 与 Bearer 鉴权：未鉴权请求被拒绝，鉴权请求和原生 MCP 成功，普通提示词也在远端 Scope 中形成了可读 Source。客户端保持证书校验，通过 `NODE_EXTRA_CA_CERTS` 提供 Node 所需的私有 CA 信任。

这条路径验证的是经 SSH 转发的跨机器 HTTPS。远端监听端口的直接 HTTPS 接入仍需另行验收；部署说明见[连接远程 Server](https://github.com/oceanbase/powercontext/blob/master/docs/zh/docs/operate/connect-remote-server.md)。

## 验证完整旅程，而不只是插件

ZCode 继续负责当前任务，PowerContext 为项目知识和工作交接提供独立的保存与读取路径。接入后的第一项实用检查，就是在普通对话里说明一条长期约束，确认它成为带来源的 Memory，再让全新任务读到它。

跑通之后，可以逐步把项目决策、协作偏好和交接里程碑放到合适的 Scope 中。每次保存和召回都有对应记录，后续任务就能沿着这些证据继续推进工作。

记忆集成最有说服力的地方，是让同一项工作真正跨过它想连接的边界：从一次对话，走到下一次对话。
