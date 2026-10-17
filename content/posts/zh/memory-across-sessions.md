---
{
  "slug": "memory-across-sessions",
  "title": "智能体的记忆，应当超越一次会话",
  "date": "2026-10-17",
  "topic": "智能体记忆",
  "summary": "从 PowerContext 的 ZCode 集成出发，梳理提示词采集、持久化上下文与新会话召回之间的完整链路。",
  "source": "https://github.com/oceanbase/powercontext/pull/1752",
  "sourceLabel": "PowerContext · PR #1752"
}
---

验证智能体记忆集成是否有用，可以从一个简单的动作开始：关闭当前对话，打开新对话，让智能体继续之前的工作。关键在于，新会话能否恢复需要的上下文，以及能否追溯这些上下文来自哪里。

本文讨论 PowerContext PR #1752 引入的 ZCode 集成。下面的实现细节与验证记录来自这项已合并的改动；更一般的架构思考则是对这些工作的理解，并不代表所有智能体框架的行为。

## 采集只是第一步

这项集成通过 `UserPromptSubmit` Hook，将项目提示词采集为 PowerContext 的 Source。Source 记录了后续记忆可以引用的原始材料。但仅仅采集到提示词，还不能证明智能体能够在未来的对话里记住它。

真正需要验证的端到端链路更长：

```text
Project prompt
    -> captured Source
    -> generated Memory
    -> a new session in the same Scope
    -> relevant context recalled
```

每一次状态转换都值得单独检查。Hook 正常运行时，记忆服务仍可能没有连通；记忆虽然生成了，却可能位于下一个会话不会使用的 Scope 中；如果召回结果没有关联 Source，就更难解释它为什么会被返回。

## 一项集成，两条接入路径

ZCode 既需要自动采集，也需要显式调用 PowerContext 的操作。这个改动把提示词 Hook、MCP 声明和项目上下文 Skill 放在同一个插件中，并让 Hook 与 MCP 共享同一个 Server URL。

共享端点可以减少一种常见的配置问题：用户以为是一项集成，内部的两部分却在连接不同的服务。它也让安装结果更容易检查。新增的 `setup zcode` 与 `doctor zcode` 命令负责安装和诊断，并保留用户已有的其他配置。

由此可以得到一个更一般的判断：安装行为本身就是集成设计的一部分。即使运行时代码正确，如果安装过程会悄悄替换用户配置，整个集成也很难令人信任。

## 将交接视为结构化状态

这个 PR 还在 MCP 输入 Schema 中保留了 Handoff 载体里可为空的字段，使最初准备好的 Handoff 能够保留原有表示，继续传递并提交。

这看似是一个小小的 Schema 细节，却会影响状态能否完整传递。如果中间工具悄悄丢弃字段，或改变允许的取值，下一步收到的状态就不再是上一步产生的状态。交接过程应当在工具边界之间保持契约，包括值被明确设为 null 的字段。

## 验证完整旅程，而不只是插件

PR 记录了开源 ZCode CLI 与官方 Windows 桌面端的验证结果，包括采集、记忆生成、新会话召回，以及 MCP Memory 和 Handoff 操作。记录中还包括通过 SSH 端口转发进行的远端 HTTPS 连接验证，使用了可信私有 CA 和 Bearer 认证。

这些观察有明确的范围。该集成最初被标记为实验性的社区集成；那次改动并未验证直接 HTTPS 入口或其他官方桌面端版本。一条连接路径测试成功，并不能推导出所有部署路径都可用。

对智能体记忆系统而言，更有说服力的证据，是沿着同一项工作跨过记忆原本要连接的边界：从一次对话，走到下一次对话。

## 来源

- [已合并的 ZCode 集成及其验证记录](https://github.com/oceanbase/powercontext/pull/1752)
- [PowerContext 项目](https://github.com/oceanbase/powercontext)
