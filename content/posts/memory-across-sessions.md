---
{
  "slug": "memory-across-sessions",
  "title": "Connecting ZCode to PowerContext: project context across sessions",
  "date": "2026-10-17",
  "topic": "Agent memory",
  "summary": "How the ZCode plugin connects hooks, MCP tools, and skills to PowerContext, from installation to automatic memory, fresh-task recall, and handoffs.",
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

A project that takes several days often brings the same conversation back: yesterday you explained the directory structure, API conventions, and release process to an agent; today you open a new task and explain them again.

The old transcript is still available, but the information worth carrying forward is scattered across many turns: why an approach was abandoned, which interfaces must remain unchanged, where verification stopped, and what should happen next.

This is the problem I wanted to address when integrating ZCode with PowerContext: **give useful project knowledge from ordinary conversations a path into persistent storage, so later tasks can use it again.**

The integration adds a plugin on the ZCode side, connecting prompt capture, context recall, and explicit memory operations to an independently running PowerContext Server. ZCode handles the current task while PowerContext carries project materials across sessions.

## What PowerContext takes care of

Four concepts help explain the integration:

| Concept | Role in a project |
| --- | --- |
| Source | Preserves original material, such as a project description submitted by a user |
| Memory | Preserves reusable project knowledge and its sources |
| Scope | Organizes context for different projects or areas of work |
| Handoff | Records an ongoing task's objective, progress, blockers, next steps, and evidence |

Suppose a user says, “This project must preserve the existing API response shape.” The statement can first be captured as a Source. Background processing then determines whether it should become Memory, which a later task can retrieve for its current question.

Continuing unfinished work requires more than a lasting convention. A receiver also needs to know what changed, what was checked, and what remains incomplete. Handoff organizes that information.

PowerContext Server stores these records. The ZCode plugin adapts them to the host so they can participate in the normal workflow.

## The integration points on the ZCode side

ZCode already provides plugins, lifecycle hooks, MCP, and skills. This integration uses three main entry points:

| Entry point | Responsibility |
| --- | --- |
| Hook | Prepares context and captures material at lifecycle events such as prompt submission |
| MCP | Lets the model explicitly search or save memory and manage handoffs |
| Skill | Guides when to use these capabilities and how to handle their results |

The overall path looks like this:

```text
User
  ↓
ZCode
  ├─ Lifecycle hooks ── HTTP ──────┐
  ├─ Native MCP client ────────────┤
  └─ Skill: guides tool use        │
                                  ↓
                         PowerContext Server
                           ├─ Source
                           ├─ Memory
                           ├─ Scope
                           └─ Handoff
```

The plugin is installed on the ZCode side. The Server is a separate process that must be started independently.

Storage, retrieval, and background processing stay with PowerContext. The plugin handles ZCode's inputs and outputs, lifecycle, connection settings, and workflows. Server capabilities can evolve through the existing integration interfaces.

The plugin source lives in [`integrations/zcode/plugins/powercontext`](https://github.com/oceanbase/powercontext/tree/master/integrations/zcode/plugins/powercontext), with this main structure:

```text
powercontext/
├─ .zcode-plugin/
├─ hooks/
├─ scripts/
├─ shared/
├─ skills/
└─ .mcp.json
```

Hook declarations, the MCP connection, and the skill are installed together, without requiring users to assemble them individually.

## How an ordinary message enters cross-session memory

The central entry point is `UserPromptSubmit`.

After a user submits a message and before the model analyzes it, the hook attempts to resolve the current Scope, prepares relevant context, and independently captures the current prompt.

```text
User submits a message
    ↓
Resolve the current Scope
    ↓
Request PreparedContext
    ↓
Capture the current prompt as a Source
    ↓
Output available context to ZCode and continue the task
```

This involves two different jobs.

**Recall existing material.** The plugin requests PreparedContext from the Server, which selects and renders relevant content. The current ZCode integration uses a bounded context of up to 8000 bytes, avoiding a full replay of historical materials on every turn.

**Preserve the current input.** The prompt is captured as a Source for subsequent configured processing. Automatic capture during ordinary conversation does not immediately create a Memory artifact.

A complete automatic memory workflow therefore crosses several stages:

```text
Ordinary project description
    → Source
    → Background Memory extraction
    → A later task requests PreparedContext
    → ZCode supplies context to the model
```

This explains why installing the plugin is only part of setup. ZCode's model handles the current conversation; Server Generation handles extraction and generation. Their model connections are configured separately.

Automatic hook failures allow the conversation to continue. Explicit MCP operations need their actual results checked before reporting a successful search, write, or handoff. The [integration guide](https://github.com/oceanbase/powercontext/blob/master/docs/zh/docs/integrations/zcode.md) documents both paths.

### Scope associates material with its project

Cross-session reuse requires capture and recall to resolve to the same Scope.

The plugin checks an explicit Scope, session binding, workspace binding, and the Server default Scope in that order. A workspace binding derives a lookup key from the normalized path and maps it to an actual Scope; the path itself is not a Scope ID.

New tasks in the same project should continue to resolve to the same Scope. Stable workspace bindings make long-term use across several projects easier to manage than placing everything in one default scope.

## Run the Server and install the plugin

The following Windows PowerShell workflow installs the Server and plugin from the same PowerContext checkout to keep their interfaces aligned. Prepare Git, uv, Python 3.11+, and Node.js 24+ available to ZCode.

### Install PowerContext

```powershell
git clone https://github.com/oceanbase/powercontext.git
Set-Location powercontext

uv tool install --force ".[cli,server]"
```

### Configure and start the Server

Generate a local configuration for the Server:

```powershell
New-Item -ItemType Directory -Force '.powercontext' | Out-Null

powercontext config init --language zh `
  --output '.powercontext/server.env'
```

Choose storage, the listening address, and model connections in the wizard. SQLite and `127.0.0.1:8000` are suitable for a first local run.

Automatic Memory generation from ordinary conversation needs Generation configured, along with Source processing and Memory scheduling. The relevant schedule settings include:

```dotenv
POWERCONTEXT_SERVER_RUNTIME_SCHEDULE_SECONDS=60
POWERCONTEXT_SERVER_RUNTIME_MEMORY_SCHEDULE_SECONDS=60
```

The two schedules process Source windows and schedule Memory generation respectively. Sixty seconds is a check interval; queues and model calls also affect completion time.

Explicit memory writes and full-text search can be used without configuring Generation. Semantic retrieval needs the corresponding Embedding configuration. See [model configuration and complete memory](https://github.com/oceanbase/powercontext/blob/master/docs/zh/docs/get-started/configure-models.md) for model and background-processing settings.

The configuration may contain credentials; keep it local to the Server and out of Git. Validate it and start the service:

```powershell
powercontext config validate `
  --env-file '.powercontext/server.env'

powercontext server run `
  --env-file '.powercontext/server.env'
```

Leave this terminal running.

### Install the ZCode plugin

Fully exit ZCode, including its system-tray process. Open another PowerShell terminal and replace this path with the absolute path to the checkout:

```powershell
$pcRepo = 'C:\path\to\powercontext'

powercontext setup zcode `
  --source $pcRepo `
  --server-url 'http://127.0.0.1:8000'

powercontext doctor zcode
```

The installer copies and registers the plugin in ZCode's user configuration while preserving other model and plugin settings.

`doctor` checks installation declarations and read-only connectivity. After reopening ZCode, confirm that native MCP tools are loaded in an actual task.

## Verify the connection through a fresh task

A plugin directory establishes that installation happened. A more useful check carries a project constraint from one task into another.

First confirm that ZCode can call `list_scopes` through PowerContext MCP, and identify the actual Scope used for this test.

Then submit an ordinary project description:

> The deployment verification color for the test project Larch is amber-6842. Every future release check must include this exact code. Briefly explain the convention without explicitly calling a memory-writing tool.

A distinctive code helps rule out common knowledge and previous test data.

Check three things next:

- The input was captured as a Source in the correct Scope.
- Background processing generated Memory containing the constraint.
- The Memory source information refers back to this Source.

Once generation is confirmed, open a completely new task in the same project and Scope. Ask only:

> What deployment verification color does Larch require? Answer from existing project context; if there is no evidence, say so.

Do not include the answer or paste the previous conversation into the new question.

Existing Windows desktop acceptance records cover ordinary prompt capture, background generation with Source attribution, and fresh-task recall. The steps are documented in the [desktop acceptance guide](https://github.com/oceanbase/powercontext/blob/master/integrations/zcode/acceptance/desktop.md).

For diagnosis, connect the Source, Memory, PreparedContext, and host input records. A correct answer alone does not establish which information path supplied it.

## Continue unfinished work with Handoff

Memory can hold enduring conventions. Handoff organizes progress on a specific task.

For example, if an API migration is only partially complete and you want to continue in another task, give an explicit request:

> Inspect the current code and completed checks, then commit a persistent handoff milestone for this work. Record the objective, completed and unfinished work, blockers, actual verification results, and next steps. Return the exact saved reference.

The receiver can continue from material such as:

```text
Objective: complete the API migration
Completed: changed modules and corresponding files
Remaining: call sites that still need migration
Verification: commands actually run and their results
Next: priority blockers and suggested order
Evidence: related files, Sources, and artifact references
```

A persistent handoff goes through preparation and commit. Continue from the exact version returned after a successful commit. Preparing a carrier alone does not establish that a persistent milestone has been saved.

The receiving agent must still inspect current code. Checks that passed days earlier and blockers recorded then may have changed. Handoff provides a starting point; the current task still needs its own execution and verification.

## What this integration made me pay attention to

Initially, the work looked like adding a few memory tools to ZCode. Connecting them revealed a complete usage path:

Ordinary conversation reaches the plugin; the Server processes material worth retaining; a new task resolves the correct Scope; recalled material enters model context; explicit operations produce real results; and handoffs remain traceable to specific versions and evidence.

That is why I continued beyond initial integration to add Scope workflows, runtime observations, lifecycle handling, and repeatable acceptance. Implementation references:

[PR #1752](https://github.com/oceanbase/powercontext/pull/1752) · [PR #1814](https://github.com/oceanbase/powercontext/pull/1814) · [PR #1850](https://github.com/oceanbase/powercontext/pull/1850)

For everyday work, the immediate change is being able to retrieve materials accumulated by the project before continuing a new task.

Decisions, conventions, and progress gain a path beyond one conversation and into the work that follows.
