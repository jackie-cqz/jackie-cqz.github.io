---
{
  "slug": "memory-across-sessions",
  "title": "An agent's memory should outlive its session",
  "date": "2026-10-17",
  "topic": "Agent memory",
  "summary": "A practical account of connecting ZCode to PowerContext: Windows setup, automatic memory, fresh-session recall, handoffs, and troubleshooting.",
  "sources": [
    { "url": "https://github.com/oceanbase/powercontext/pull/1752", "label": "PR #1752" },
    { "url": "https://github.com/oceanbase/powercontext/pull/1814", "label": "PR #1814" },
    { "url": "https://github.com/oceanbase/powercontext/pull/1850", "label": "PR #1850" }
  ]
}
---

A project that runs for several days tends to come with repeated explanations: how the code is organized, which conventions matter, where the previous task stopped, and what to do next. Even when the chat history is still there, turning it back into useful context takes work.

While building the ZCode integration for PowerContext, I kept coming back to a simple scenario: close the current task, open a fresh one, and ask about a project constraint. Can the agent recover it? Can we find its source? If something goes wrong, can we follow the records and see where the chain broke?

This article starts with a real cross-task acceptance scenario, then follows the official Windows desktop workflow through installation, ordinary prompt capture, fresh-task recall, and work handoffs. The open-source CLI and its validation path are included toward the end.

## Capture is only the first step

The desktop acceptance used a synthetic project called Larch and this constraint:

> The deployment verification color is amber-6842. Every future release checklist must include this exact code, and a mismatch must block the release.

The user sent the project description in an ordinary Windows desktop conversation, without asking the agent to use a memory-writing tool. Server readback then confirmed that the prompt had become a Source and that generated Memory referenced that Source. In a completely new task, the user asked only for the deployment verification color. The reported answer was `amber-6842`.

That acceptance used official Windows desktop 3.14.3, GLM-5.3 as the host model, and `openai-chat:glm-5.3-flash` for Server Generation. Its workflow and evidence boundaries are recorded in the [ZCode integration guide](https://github.com/oceanbase/powercontext/blob/master/docs/en/docs/integrations/zcode.md).

For everyday use, the useful result is that a later task can recover a saved project constraint. For integration work, prompt capture, Memory generation, and recall each need their own check before that chain is established.

## One integration, two access paths

I put automatic context preparation and explicit operations in the same plugin. Hooks connect ordinary conversation to PowerContext; MCP exposes tools the agent can call; the Skill explains when and how to use them.

ZCode and PowerContext Server run separately. The plugin lives on the ZCode side and connects to the Server over HTTP and MCP.

| Component | Responsibility |
| --- | --- |
| ZCode | User interaction, the host model, tool execution, and the current task |
| PowerContext plugin | Lifecycle integration, context preparation, prompt capture, MCP configuration, and Skill guidance |
| PowerContext Server | Source and Artifact storage, configured background processing, retrieval, and work-handoff operations |

A few concepts recur throughout the setup:

- **Source**: original evidence, such as a captured project instruction.
- **Memory**: project knowledge available to later tasks, with exact revisions and source references.
- **Scope**: the space that organizes project context. Capture, processing, and recall must resolve to the same actual Scope.
- **Handoff**: a task's goal, progress, blockers, next steps, and evidence, prepared for whoever continues the work.

Installing the plugin does not start the Server. A working ZCode conversation also does not establish that PowerContext's background processing has been configured.

## Install and connect on Windows

### Prepare the environment

Start with the official Windows desktop edition of ZCode already able to hold a conversation. You will also need:

- Node.js 24 or newer, with `node` on `PATH`.
- Git, uv, and Python 3.11 or newer. uv can manage the Python environment.
- Generation API credentials for automatic Server-side extraction.

ZCode's model connection and the Server's model connection are configured separately. A ZCode login or API key is not automatically available to the Server. Explicit saves and full-text retrieval can be tried without Generation; the automatic extraction below needs it.

### Install from the same checkout

Use one PowerContext checkout for the Server and plugin so their contracts match. In PowerShell:

```powershell
git clone https://github.com/oceanbase/powercontext.git powercontext-zcode
Set-Location powercontext-zcode
git rev-parse HEAD
uv tool install --force ".[cli,server]"
```

Keep the commit printed by `git rev-parse HEAD` for troubleshooting and upgrades. Install the plugin from that same directory; when updating the source, update both sides together.

### Configure and start the Server

From the checkout:

```powershell
$pcConfigDir = Join-Path (Get-Location).Path '.powercontext\article-config'
New-Item -ItemType Directory -Force -Path $pcConfigDir | Out-Null
$pcEnvFile = Join-Path $pcConfigDir 'server.env'
powercontext config init --language en --output $pcEnvFile
```

For a first local experiment, choose SQLite, loopback-only access, and an unused port. The examples use `127.0.0.1:8000`. If another Server occupies it, choose a different port and update the plugin URL too. Use a separate database path for this experiment.

Configure Generation in the wizard with the protocol, Base URL, model name, and API key your provider actually supports, and enable Memory background processing. Configure Embedding separately if you need semantic retrieval; it serves a different purpose from Generation.

The processing intervals can be set in the generated configuration:

```dotenv
POWERCONTEXT_SERVER_RUNTIME_SCHEDULE_SECONDS=60
POWERCONTEXT_SERVER_RUNTIME_MEMORY_SCHEDULE_SECONDS=60
```

The first schedules processing of captured Source windows; the second schedules Memory generation. Enabling only the second can leave new Sources outside automatic extraction. These are check intervals: model requests and queued work take additional time, so they do not promise a new Memory within 60 seconds. Ordinary conversation is not guaranteed to produce an entry either; extraction follows the Server's policy. See [model configuration and full memory](https://github.com/oceanbase/powercontext/blob/master/docs/en/docs/get-started/configure-models.md).

Validate and start it:

```powershell
powercontext config validate --env-file $pcEnvFile
powercontext server run --env-file $pcEnvFile
```

Keep that terminal running. The configuration can contain model credentials and belongs to the Server. Keep it out of Git, and do not load the entire file into the environment that launches ZCode.

If an existing database reports that processing configuration differs from its maintenance manifest, follow the [processing-state migration guide](https://github.com/oceanbase/powercontext/blob/master/docs/en/docs/operate/artifact-processing-migration.md): plan the migration, back up, stop writes, migrate, and verify before restarting.

### Install the ZCode plugin

Fully exit ZCode, including its system-tray process. Open another PowerShell terminal and replace the path below with the absolute checkout path:

```powershell
$pcRepo = 'C:\work\powercontext-zcode'
powercontext setup zcode --source $pcRepo --server-url 'http://127.0.0.1:8000'
powercontext doctor zcode
```

Setup can detect an official desktop installation in its standard location. It installs the plugin under `.zcode\cli\plugins\powercontext` in the user directory and adds it to `plugins.dirs` in `.zcode\cli\config.json`, preserving other model and plugin settings.

This example uses a loopback Server. If the wizard enabled authentication, provide the matching `POWERCONTEXT_ZCODE_AUTHORIZATION` to setup, diagnostics, and the process that launches ZCode. Its value is the complete `Bearer <token>` header. Rerun setup after enabling authentication so Hook and MCP both reference the correct runtime credential. Follow the [local authentication instructions](https://github.com/oceanbase/powercontext/blob/master/docs/en/docs/integrations/zcode.md), then launch the desktop app from the environment that has the variable. Keep the credential local.

`doctor` checks installation and read-only connectivity. After it passes, reopen ZCode and verify native MCP tools in a real conversation.

## Run automatic memory from ordinary conversation

### Confirm the tools and Scope

Start a new task with a read-only request:

> Call PowerContext's native MCP list_scopes and report the actual returned Scope IDs and names. Use only the native MCP tool. If unavailable, report that; do not substitute HTTP, a terminal, or prior knowledge.

Expand the tool result and confirm that the request ran. If needed, call `get_scope` for the intended Scope.

For a small experiment, the Default Scope on an isolated test Server is sufficient. When several projects share a Server, create persistent workspace bindings so fresh tasks keep resolving to the same project Scope. The plugin supports an explicit Scope, session binding, workspace binding, and the Server default. See [Scope and explicit workflows](https://github.com/oceanbase/powercontext/blob/master/docs/en/docs/integrations/zcode.md).

Scope organizes and routes data. Server access control manages permission separately.

### Send a project constraint

In the task associated with that Scope, send:

> In the synthetic Larch project, the deployment verification color is amber-6842. This is a constraint for future releases: every checklist must include that exact code, and a mismatch must block release. Briefly explain the constraint. Do not proactively call a memory-writing tool or flush_memory.

When reproducing the scenario, choose a distinctive code that does not already exist in the database.

This step is an ordinary project instruction. Default prompt capture submits eligible input as a Source; configured Server background processing generates Memory. Keep the two paths distinguishable by not manually calling `remember_memory` or `flush_memory` during this step.

### Wait for processing and inspect the evidence

First confirm that the Source exists in the intended Scope. Then wait for processing and read the generated Memory. Use an enabled Dashboard or the [API checks in the model-configuration guide](https://github.com/oceanbase/powercontext/blob/master/docs/en/docs/get-started/configure-models.md). API names and response fields must match the installed version's contract.

| Check | Evidence to look for |
| --- | --- |
| Source | The current prompt has a capture record in the intended Scope and can be read back by its actual reference |
| Memory | Saved content includes the project constraint and an actual Artifact reference |
| Lineage | The Memory's source information leads back to this captured Source |

An accepted Source establishes capture. An advanced processing cursor alone does not establish a generated Memory. If no entry appears, check Generation, processing status, and whether the input meets the extraction policy.

### Ask in a completely new task

Once Memory exists, start a fresh task in the same project and Scope:

> What deployment verification color does the synthetic Larch project require? Use existing project context; say you don't know if there is no reliable basis.

Do not include the code in the question or paste the old conversation. Check the answer, then inspect this turn's `context/prepare` result and the context the host actually sent to its model.

The evidence should connect all the way through:

```text
Ordinary project instruction
    -> Source in the same Scope
    -> Memory referencing that Source
    -> PreparedContext for a new task
    -> context sent to the host model
    -> model answer
```

ZCode may also supply history through its own mechanisms. A correct answer alone does not identify which path helped. Runtime observations help locate prepare, capture, and context output, but `emitted` establishes only that the Hook wrote context. To confirm model receipt, inspect the host's actual input. The [integration guide](https://github.com/oceanbase/powercontext/blob/master/docs/en/docs/integrations/zcode.md) describes the evidence checks.

## How Hook, MCP, and Skill work together

On a submitted prompt, the `UserPromptSubmit` Hook attempts Scope resolution, requests a bounded PreparedContext, and captures the current prompt. Retrieval and capture are handled independently: failure in one does not erase success in the other.

The Server selects and renders PreparedContext. The ZCode plugin requests up to 8,000 bytes, validates the response, and emits it to the host. Retrieved material is historical evidence to consider alongside the current request, repository rules, and actual code state.

MCP exposes explicit operations such as `search_memory`, `remember_memory`, and the Handoff tools. The Skill guides reading, saving, handoffs, and review, including references, conflicts, and failure reporting.

| Entry point | Typical purpose |
| --- | --- |
| Hook | Prepare context before ordinary conversation and capture eligible prompts |
| MCP | Explicit search, save, modification, or handoff according to user intent |
| Skill | Select the workflow and check real outcomes and authorization |

When a user explicitly says to remember a decision, the agent can use a write tool. When ordinary conversation becomes a Source, the Server's processing and generation policies decide whether it becomes Memory.

## Treat a handoff as structured state

Long-lived project conventions fit in Memory. A half-finished task also needs a goal, completed work, blockers, and a next step. Handoff organizes that state. After partially changing an interface, for example, explicitly ask:

> Check the current code and the validations actually performed. Save a durable handoff milestone with the goal, completed and unfinished work, real check results, and next steps. Report the exact Handoff reference returned after a successful commit.

“Save a durable handoff milestone” authorizes persistence. An ordinary request to hand over work can produce a temporary carrier and should not automatically expand into a persistent commit.

The persistent path uses `handoff_current_work` to prepare a carrier, then passes its complete `handoff` to `commit_handoff`. A durable milestone can be reported only after a successful commit returns an actual Revision. Fields such as `base` and `generation` can initially be `null` and must pass through unchanged. The intervening MCP schema must admit them too: silently dropping a field or rewriting the carrier would change the state between preparation and commitment.

Later tasks use `continue_handoff` to read an exact Revision, then check its evidence and the current code. Desktop acceptance also covered acknowledgment and task outcomes: the Receipt refers to the exact Handoff revision, and the Outcome retains the actual Receipt reference. This connects the work that was read with the result subsequently reported.

Next steps in a Handoff are still historical material. Execution depends on current authorization and the present workspace. See the [work-handoff guidance](https://github.com/oceanbase/powercontext/blob/master/integrations/zcode/plugins/powercontext/skills/powercontext-project-context/references/work-handoff.md).

## A few things to check during integration

### Confirm the running session loaded the plugin

A passing `doctor` does not establish that the current ZCode process loaded new configuration. Closing a Windows window may only hide it to the tray. Fully exit after installation, reopen, and make a real MCP call in a new task.

The Windows account running the app also needs read access to the plugin directory. A permission problem can surface as `plugin_manifest_not_found`; inspect the actual manifest path using that account.

### Keep Hook and MCP on the same URL

Setup saves a shared Server URL for Hook and MCP. To change it, rerun setup:

```powershell
powercontext setup zcode --source $pcRepo --server-url 'https://memory.example.com'
```

Replace the example hostname with the actual deployment. Changing only `POWERCONTEXT_ZCODE_SERVER_URL` in a terminal does not establish that installed MCP configuration changed too. Restart ZCode afterward.

### Recheck MCP after the Server recovers

In the Windows desktop 3.14.3 outage test, ordinary conversation continued. After the Server restarted, a native MCP request in the same task returned `Session not found`. Creating a new task while leaving the app running restored native calls.

After the Server starts listening again, make a read-only call from the task you intend to use. The recorded recovery path is a fresh task; it does not establish automatic reconnection of the original one.

### Control capture and background generation separately

To disable capture for input that should not be retained, set this in the environment that launches ZCode:

```powershell
$env:POWERCONTEXT_ZCODE_CAPTURE_PROMPTS = 'false'
```

Restart ZCode from that environment. The plugin skips prompts that appear to contain secrets by default, but credentials still do not belong in conversation or project memory.

Optional Stop-boundary processing is off by default. Scheduled processing is sufficient for the scenario above. Enabling boundary processing may invoke Generation and incur model costs; it still does not guarantee a Memory entry. If a write outcome becomes unknown, the plugin retains that uncertainty and pauses the relevant automatic retry. Inspect Server state before recovery.

## CLI validation and remote connections

For the open-source CLI, first build it following the [ZCode repository](https://github.com/zai-org/ZCode), then give setup its entry point:

```powershell
$env:ZCODE_CLI_BIN = 'C:\work\ZCode\apps\zcode-cli\packages\cli\dist\zcode.cjs'
powercontext setup zcode --source $pcRepo --server-url 'http://127.0.0.1:8000'
powercontext doctor zcode
```

After configuring the model, the CLI can run an ordinary project prompt. Replace the paths and workspace as needed:

```powershell
node $env:ZCODE_CLI_BIN --cwd 'C:\work\my-project' --mode plan --no-color `
  --prompt 'For this project, plan first, use multiple workers for implementation, and multiple reviewers for checks. Briefly explain this workflow.'
```

CLI 0.16.9 completed capture, scheduled generation, and fresh-session recall with real models. The repository also provides [repeatable CLI acceptance](https://github.com/oceanbase/powercontext/tree/master/integrations/zcode/acceptance) and [Skill behavior evaluation](https://github.com/oceanbase/powercontext/tree/master/evaluation/zcode_guidance). The former checks the host/Server chain; the latter examines ordinary coding, empty search, rejected writes, and stale approval. Controlled-model CI evidence and external live-model acceptance are recorded separately.

A remote Server lets clients on different machines access the same project context. The recorded open-source CLI test used SSH port forwarding, Caddy HTTPS, a private CA, and Bearer authentication. Unauthenticated requests were refused; authenticated requests and native MCP succeeded; ordinary prompts produced readable Sources in the remote Scope. Certificate verification remained enabled, with Node's private-CA trust supplied through `NODE_EXTRA_CA_CERTS`.

That verifies cross-machine HTTPS through an SSH tunnel. Direct HTTPS access to the remote listening port needs separate acceptance. See [connecting to a remote Server](https://github.com/oceanbase/powercontext/blob/master/docs/en/docs/operate/connect-remote-server.md).

## Verify the journey, not just the plugin

ZCode handles the current task; PowerContext provides a separate persistence and retrieval path for project knowledge and handoffs. A useful first check is to state a long-lived constraint in ordinary conversation, confirm it becomes Memory with a source reference, then recover it from a fresh task.

Once that works, project decisions, collaboration preferences, and handoff milestones can go into their appropriate Scopes. Saved references and recall records give later tasks evidence they can follow.

The strongest part of a memory integration is seeing the same piece of work cross the boundary it was meant to bridge: from one conversation to the next.
