---
{
  "slug": "memory-across-sessions",
  "title": "新开一个会话，不必再从头说起",
  "date": "2026-10-17",
  "topic": "智能体记忆",
  "summary": "项目做了几天，换个会话却又要重新交代背景。我给 ZCode 接入 PowerContext，想让之前的约定、决策和进度，能在下一次工作里接着用。",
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

之前参与 Agent 研发时，我做过一些记忆获取与存储相关的工作，也参考过 Hermes Agent 的设计，慢慢对长期偏好有了更具体的认识：用户习惯怎样的回答、偏好什么样的工作方式，这些相对稳定的信息，应该能在后续的交互里继续起作用。

Hermes 的[内置记忆机制](https://hermes-agent.nousresearch.com/docs/user-guide/features/memory)把用户偏好、沟通方式等保存在 `USER.md`，把环境信息、项目约定等记在 `MEMORY.md`，并在新会话开始时加载这些内容。这也让我开始留意，哪些信息值得长期保留，哪些只和眼前这次任务有关。

最近，组里的个人桌面 Agent 研发推进得很快。我负责的多个 feature 分散在不同分支，有些还涉及不同的 harness。来回切换时，除了代码本身，还有不少已经讨论过的背景：接口为什么这么设计，哪些约定不能改，一个功能现在推进到了哪一步。

可每次新开一个会话，这些背景就很容易重新变成一段需要补充的说明。代码还在，工作也没停，Agent 却未必知道我们为什么走到了这里。此前关注的是怎样记住用户的长期偏好，现在更直接的问题是，怎样把一个项目里已经发生的事情也延续下来。

我希望新的会话能接住之前的工作。已经确定的接口约定，不用每次重新解释；走不通的方案，有记录可以回看；上次做到一半的任务，也能找到继续的起点。

给 ZCode 接入 PowerContext，就是我围绕这个想法做的一次尝试。ZCode 继续处理眼前的任务，PowerContext 保存可以复用的项目材料，插件则把它们接进平常的对话和工作流程。

这篇文章从“哪些事情值得留下来”讲起，再看看一条普通消息怎样被采集、整理，并在新任务里找回来。后半部分保留了安装和验证步骤，方便实际试一遍。

## 先把值得记住的事留下来

项目里需要延续的内容，有时只是一条约定，有时是一项决定背后的理由，还有时是做到一半的工作状态。把它们保存下来时，也需要保留来处，方便以后核对。

PowerContext 用下面几种材料组织这些信息：

| 概念 | 在项目中有什么用 |
| --- | --- |
| Source | 保存原始材料，例如用户提交的一条项目说明 |
| Memory | 保存可以继续复用的项目知识，并关联来源 |
| Scope | 组织不同项目或工作范围内的上下文 |
| Handoff | 记录进行中任务的目标、进度、阻塞、下一步与证据 |

例如，用户在对话里说“这个项目以后都要保留现有 API 的响应结构”，这句话可以先被采集为 Source。后台处理再判断它是否值得形成 Memory，后面的任务根据当前问题取回相关内容。

如果需要接续的是一项做到一半的工作，仅保存一条长期约定还不够。接手者还需要知道已经改过什么、验证过什么，以及哪些部分尚未完成，这时就可以使用 Handoff。

这些数据由 PowerContext Server 保存。ZCode 插件承担宿主适配，让它们能出现在正常的工作流程里。

## 让记忆接进日常工作

我希望用户仍然可以像平常一样和 Agent 讨论项目：需要主动查找或保存时有工具可用，开始处理一条新消息时，也有机会带回相关的旧材料。

ZCode 提供的插件、生命周期 Hook、MCP 和 Skill 等入口，让这条使用路径有了落点。这次集成主要使用三部分：

| 入口 | 职责 |
| --- | --- |
| Hook | 在用户提交提示词等生命周期节点准备上下文、采集材料 |
| MCP | 让模型主动搜索、保存记忆或处理工作交接 |
| Skill | 指导模型什么时候使用这些能力，以及怎样处理结果 |

整体链路可以画成这样：

```text
用户
  ↓
ZCode
  ├─ 生命周期 Hook ── HTTP ─────┐
  ├─ 原生 MCP 客户端 ───────────┤
  └─ Skill：指导模型使用工具     │
                              ↓
                     PowerContext Server
                       ├─ Source
                       ├─ Memory
                       ├─ Scope
                       └─ Handoff
```

插件安装在 ZCode 一侧，Server 是另一个需要单独启动的进程。

这样划分之后，存储、检索和后台处理仍然由 PowerContext 统一提供；插件主要处理 ZCode 的输入输出、生命周期、连接配置和工作流。后续 Server 能力演进时，也可以沿着已有接口继续适配。

对应的插件代码位于 [`integrations/zcode/plugins/powercontext`](https://github.com/oceanbase/powercontext/tree/master/integrations/zcode/plugins/powercontext)，主要结构如下：

```text
powercontext/
├─ .zcode-plugin/
├─ hooks/
├─ scripts/
├─ shared/
├─ skills/
└─ .mcp.json
```

Hook 声明、MCP 连接和 Skill 都随插件一起安装，用户不需要分别拼装。

## 这次说过的话，下次怎样找回来

用户正常提交一条消息时，插件就有机会把已有材料带回来，也把这次输入留作后续处理的来源。实现中用到的关键入口是 `UserPromptSubmit`。

用户提交消息、模型开始分析之前，Hook 会尝试解析当前 Scope，再准备相关上下文，并独立采集当前提示词。

```text
用户提交消息
    ↓
解析当前 Scope
    ↓
请求 PreparedContext
    ↓
采集当前提示词为 Source
    ↓
把可用上下文输出给 ZCode，继续当前任务
```

这里有两件不同的工作。

**召回已有材料。** 插件向 Server 请求 PreparedContext，由 Server 选择并渲染相关内容。当前 ZCode 接入使用最多 8000 字节的有界上下文，避免每轮都把历史材料完整搬进来。

**保存当前输入。** 当前提示词被采集为 Source，后续再由 Server 按配置处理。普通对话中的自动采集，不等于立即生成一条 Memory。

因此，一次完整的自动记忆过程会跨过几个阶段：

```text
普通项目说明
    → Source
    → 后台提取 Memory
    → 后续任务请求 PreparedContext
    → ZCode 将上下文交给模型
```

这也解释了为什么安装插件后，还需要配置 Server 的后台能力。ZCode 的模型负责当前对话，Server 的 Generation 负责材料提取与生成，两边分别配置模型连接。

自动 Hook 失败时，对话可以继续。显式调用 MCP 工具时，则需要检查真实返回结果，才能判断搜索、写入或交接是否成功。[接入文档](https://github.com/oceanbase/powercontext/blob/master/docs/zh/docs/integrations/zcode.md)中记录了这两条路径的行为。

### Scope 决定这些材料属于哪个项目

跨会话复用的前提，是采集和召回落到同一个 Scope。

ZCode 插件会按显式 Scope、session binding、workspace binding 和 Server 默认 Scope 的顺序解析。工作区绑定使用规范化路径生成定位键，再映射到实际 Scope；路径本身不是 Scope ID。

同一个项目开新任务时，应继续解析到相同 Scope。长期使用多个项目时，建立稳定的 workspace binding，会比把所有材料都放在默认范围内更容易管理。

## 把这条链路跑起来

下面以 Windows PowerShell 为例，从同一份 PowerContext 源码安装 Server 和插件，方便保持接口版本一致。需要提前准备 Git、uv、Python 3.11+，以及能被 ZCode 找到的 Node.js 24+。

### 安装 PowerContext

```powershell
git clone https://github.com/oceanbase/powercontext.git
Set-Location powercontext

uv tool install --force ".[cli,server]"
```

### 配置并启动 Server

先生成一份供 Server 使用的本地配置：

```powershell
New-Item -ItemType Directory -Force '.powercontext' | Out-Null

powercontext config init --language zh `
  --output '.powercontext/server.env'
```

在向导中选择存储、监听地址和模型连接。首次本地体验可以使用 SQLite 与 `127.0.0.1:8000`。

如果要体验普通对话自动生成 Memory，需要配置 Generation，并启用 Source 处理和 Memory 调度。相关调度配置包括：

```dotenv
POWERCONTEXT_SERVER_RUNTIME_SCHEDULE_SECONDS=60
POWERCONTEXT_SERVER_RUNTIME_MEMORY_SCHEDULE_SECONDS=60
```

两个调度分别负责处理 Source 窗口和调度 Memory 生成。这里的 60 秒表示检查间隔，实际生成还受队列和模型调用影响。

显式保存记忆和全文检索可以先不配置 Generation；语义检索则还需要相应的 Embedding 配置。模型及后台处理说明见[配置模型与完整记忆](https://github.com/oceanbase/powercontext/blob/master/docs/zh/docs/get-started/configure-models.md)。

配置文件可能包含凭据，只供 Server 本地读取，不提交到 Git。完成后校验并启动：

```powershell
powercontext config validate `
  --env-file '.powercontext/server.env'

powercontext server run `
  --env-file '.powercontext/server.env'
```

保持这个终端运行。

### 安装 ZCode 插件

完全退出 ZCode，包括系统托盘中的进程。另开 PowerShell，把下面的路径替换成刚才的仓库绝对路径：

```powershell
$pcRepo = 'C:\path\to\powercontext'

powercontext setup zcode `
  --source $pcRepo `
  --server-url 'http://127.0.0.1:8000'

powercontext doctor zcode
```

安装器会复制插件，并将其注册到 ZCode 的用户配置中，保留其他模型和插件设置。

`doctor` 用于检查安装声明与只读连接。重新打开 ZCode 后，还要在真实任务中确认原生 MCP 工具已经加载。

## 换个会话，看看它还记不记得

要看看记忆有没有帮上忙，可以从一条具体的项目约定开始：先在普通对话中说明，再换一个没有带上旧聊天记录的新任务，看看还能不能找回来。

先在 ZCode 中确认能通过 PowerContext MCP 调用 `list_scopes`，找到本次使用的真实 Scope。

然后发送一条普通项目说明，例如：

> 测试项目 Larch 的部署验证颜色是 amber-6842。以后每次发布检查都要包含这个准确代号。请简要解释这项约定，不要主动调用记忆写入工具。

这里故意使用一个独特代号，方便排除常识推断和旧测试数据的影响。

接着检查三件事：

- 当前输入是否被采集到正确 Scope 的 Source。
- 后台是否生成了包含该约束的 Memory。
- Memory 的来源是否能对应到本次 Source。

确认生成之后，在同一项目和 Scope 下开启全新任务，只问：

> Larch 项目的部署验证颜色是什么？请根据已有项目上下文回答，没有依据就说不知道。

新问题里不再带上答案，也不粘贴上一轮聊天记录。

已有的 Windows 桌面验收记录覆盖了这条路径：普通提示词采集、后台生成带来源的 Memory，以及新任务召回。相关步骤见[桌面验收文档](https://github.com/oceanbase/powercontext/blob/master/integrations/zcode/acceptance/desktop.md)。

实际排查时，还需要把 Source、Memory、PreparedContext 和宿主输入对应起来。单凭模型回答正确，仍不足以确定信息来自哪条路径。

## 做到一半的工作，也要交接清楚

项目约定能帮 Agent 理解背景，而接续一项做到一半的工作，还需要更具体的状态：改了哪些文件，哪些检查已经做过，哪里仍然卡着。

这些进度可以组织成 Handoff，留给下一次任务读取。

例如，接口迁移只完成了一部分，接下来准备换任务继续，可以明确告诉 Agent：

> 请检查当前代码和已经执行的验证，将这次工作提交为持久交接里程碑。记录目标、已完成事项、未完成事项、阻塞、真实验证结果和下一步，并返回保存后的精确引用。

接手时就能围绕这些材料继续：

```text
目标：完成接口迁移
已完成：已改动的模块与对应文件
待处理：尚未迁移的调用点
验证：实际运行过的命令及结果
下一步：优先处理的阻塞与建议顺序
证据：相关文件、Source 和产物引用
```

持久交接会经历准备与提交；提交成功后，再使用返回的准确版本继续工作。准备出一份交接载体，并不等于已经保存了持久里程碑。

后续 Agent 读取交接后，也要结合当前代码检查。几天前通过的测试、当时记录的阻塞，都可能已经发生变化。Handoff 提供一个可靠的接续入口，当前任务仍然需要自己的执行与验证。

## 让下一次工作有个清楚的起点

做这次接入时，我更想看到这样的使用体验：用户像平常一样讨论项目，一些已经说清的事情被留下来；新任务开始时，Agent 能找到相关材料，少让用户重新补一遍背景。

为了让这种体验真正成立，采集、处理、Scope、召回和宿主输入都要连起来。出错时，也要能查到材料停在了哪一步。保存一份交接，还需要知道接手者读的是哪个版本，以及当时的结论有什么依据。

所以，我在接入之外，也继续补了 Scope 工作流、运行观察、生命周期处理和可重复验收。实现参考：

[PR #1752](https://github.com/oceanbase/powercontext/pull/1752) · [PR #1814](https://github.com/oceanbase/powercontext/pull/1814) · [PR #1850](https://github.com/oceanbase/powercontext/pull/1850)

新的会话仍然需要看当前代码、确认现场状态。旧材料的价值，是让它有一个更清楚的起点，知道之前决定过什么，做过什么，又为什么留下这些安排。

我希望以后再打开一个新任务时，可以少说一遍“我先给你介绍一下这个项目”，更快地回到“我们接着上次的工作往下做”。
