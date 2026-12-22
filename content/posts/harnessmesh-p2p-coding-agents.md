---
{
  "slug": "harnessmesh-p2p-coding-agents",
  "title": "HarnessMesh: peer-to-peer delegation for coding agents",
  "date": "2026-12-17",
  "topic": "Developer tools",
  "featured": true,
  "summary": "A Rust peer-to-peer mesh that lets coding agents discover peers over LAN or Tailscale, delegate work via MCP and ACP, and recover results by request ID without a central server.",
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

Working with coding agents across more than one computer quickly runs into awkward boundaries. You might be editing code in Pi on a Mac when you need a Windows workstation with a specific SDK to run a test suite. Or you may have already investigated a failure in a DeepSeek Harness window and want another agent to ask a quick follow-up without copying the whole transcript into a new chat.

[HarnessMesh](https://github.com/jackie-cqz/HarnessMesh) is a Rust project I built around that gap. It gives existing coding agents [MCP](https://modelcontextprotocol.io/) tools for peer discovery, task delegation, and result recovery. Each computer keeps control over its own projects, credentials, and permissions, and peers talk directly over a LAN or Tailscale without a central server.

## Why coding agents get stuck on one machine

Most agent setups assume that the model client, the repository checkout, and the execution toolchain all live on the same host. Moving work to another machine usually means pushing temporary branches, opening SSH sessions manually, or pasting logs back and forth.

HarnessMesh treats each machine as an independent node running a local daemon (`hmesh daemon ensure --init`). On the sending side, an agent only needs an MCP connection to discover what peers are available and submit work. On the receiving side, the owner explicitly chooses which projects, recipes, or live sessions are reachable.

```text
Mac (Codex / Pi)
  -> MCP tools (mesh_route / mesh_send / mesh_submit_task)
  -> local hmesh daemon
  -> mTLS over LAN or Tailscale (pinned certificates)
  -> remote hmesh daemon (Windows / Linux)
  -> ACP adapter, isolated Git worktree, or shared native window
```

## Three ways work moves across the mesh

Not every remote request needs full repository write access. HarnessMesh separates delegation into three distinct paths so the receiver can match permissions to the task:

| Goal | Target on receiver | Primary entry point |
| --- | --- | --- |
| Ask a follow-up using an existing conversation | A verified, shared Pi or DeepSeek Harness window (remote turns have tools disabled) | Pi `/mesh` commands or `mesh_live_session` |
| Read code, edit files, or continue an authorized session | A managed [ACP](https://agentclientprotocol.com/) agent scoped to the receiver's project permissions | `mesh_list_agents`, `mesh_send`, `mesh_wait` |
| Verify an exact revision in a specific environment | A registered fixed test recipe running inside an isolated Git worktree | `mesh_find_candidates`, `mesh_preflight_task`, `mesh_submit_task` |

A receiver can also enable a separately verified Pi background worker. One deliberate guardrail: if a shared window goes offline, HarnessMesh does not silently redirect its request to a background worker or another window that happens to share the same name.

## Pairing, trust boundaries, and mTLS

Connecting two computers separates device identity from execution authority. Pairing only establishes who a peer is; it does not automatically let that peer run tools, read sessions, or pull diffs.

- **Network modes**: a node can receive over a LAN or existing VPN (`hmesh setup --full --network direct`), join a signed-in Tailscale network (`hmesh setup --full --network tailscale`), or participate strictly as a sender (`hmesh setup --mcp-only`).
- **Out-of-band pairing**: the receiver displays a code with `hmesh pair show`, the sender runs `hmesh pair request --code`, and the receiver checks the sender's `node show` fingerprint before approving via `hmesh inbox approve pair:REQUEST_ID --expect-fingerprint FINGERPRINT`.
- **Mutual TLS**: peers authenticate with pinned certificates over mTLS, with an optional self-hosted relay when direct connectivity is unavailable.
- **Scoped access**: after pairing, each side explicitly enables discovery (`hmesh native discovery PEER_ID enable`), sets profile scope (`hmesh native scope PROFILE_ID cross-computer --discoverable`), and decides whether incoming requests require manual confirmation (`hmesh peers access PEER_ID confirm`).

## From uncommitted Mac diff to Windows test report

The concrete workflow I designed HarnessMesh around is validating uncommitted changes from a Mac on a Windows machine that has the right SDK installed.

:::steps
Discover and preview
On the Mac, `mesh_find_candidates` or `mesh_route` matches peers by project, OS, SDK, and Git commit. `mesh_route` previews by default and asks you to choose when multiple targets fit equally well.
---
Run in an isolated worktree
Before submission, you review the selected files and patch digest. The Windows receiver applies the approved input in an isolated Git worktree and runs its registered local test recipe.
---
Verify and retrieve artifacts
Use `mesh_verify_task` to check the outcome and `mesh_get_artifacts` to fetch authorized reports. If the executor produced changes, `hmesh workspace pull` previews them and requires local owner confirmation plus a current `task.diff` grant before applying.
:::

For asynchronous jobs, native profiles can subscribe to status updates with `mesh_events` or catch up on unread notifications after reconnecting via `hmesh events --as codex list`. Availability and capability changes can also be tracked dynamically with `mesh_watch` or `hmesh agent-network watch`.

## Asking an open session without copy-pasting

Sometimes the context you need is already sitting in an open Pi or DeepSeek Harness window on another machine. With the native host plugin loaded, the receiver verifies one specific window and shares it with a designated source computer and agent profile. Returning reply text requires permission from both the host and the share.

From a registered Pi session, querying that shared window takes three commands:

```text
/mesh find <target-node-uuid>
/mesh send 1 What did the last three failing tests have in common?
/mesh get <target-node-uuid> <request-uuid>
```

Selection results expire after 60 seconds so stale indices do not accidentally hit the wrong window. By default, replies are fetched on demand rather than automatically waking the original conversation, avoiding unexpected model calls unless the user opts into notifications or wake delivery. MCP clients such as Codex can drive the same flow through `mesh_live_session`.

## Supported agents and local recovery

HarnessMesh ships with 12 built-in integration manifests (`hmesh --json integrations list`), and `hmesh --json integrations probe pi` reports what the local machine can run and which checks are missing.

| Product | Managed ACP receiver | MCP setup for sending | Shared native window |
| --- | --- | --- | --- |
| Pi | `pi-acp` | Review and apply | Pi extension |
| DeepSeek Harness | `dsh --profile acp` | Web profile patch | DSH Web plugin |
| Codex | `codex-acp` | Review and apply | — |
| Claude Code | `claude-agent-acp` | Review and apply | — |
| OpenCode | `opencode acp` | Review and apply | — |
| Hermes, Kimi Code, MiniMax Code | `hermes` / `kimi` / `mcode acp` | Manual import | — |
| ZCode, TRAE, Qoder, WorkBuddy | — | Manual import | — |

Network hiccups are expected in multi-machine setups, so recovery is anchored on request IDs. After a disconnect, the sending side looks up the original request first (`hmesh request show REQUEST_ID --include-result`, `mesh_get_request`, `mesh_wait`, or `/mesh get`) rather than resending the same work under a new ID and running it twice.

To watch activity across machines without touching running tasks, `hmesh panel` starts a read-only local monitor showing **Current work**, **Recent results**, and **Delegations**, along with reported token, cache, and cost receipts that respect active privacy settings.

## Current status and what comes next

HarnessMesh is still experimental, and I keep the test surface explicit about what is verified versus what still needs field testing. CI runs across Linux, macOS, and Windows using temporary nodes and fixtures without paid model calls:

```sh
cargo test --locked --workspace
cargo build --locked -p hmesh-cli -p hmesh-fixture
node scripts/live-sessions-smoke.mjs
node scripts/live-recovery-smoke.mjs
node scripts/management-smoke.mjs
node scripts/monitor-smoke.mjs
```

Native window delivery has been exercised with Pi 1.4.0 and DeepSeek Harness Web 0.2.2-rc.5 across isolated nodes on a single Mac; a physical Mac-to-Windows run for that specific path is still on the checklist. Next, I want to keep refining cross-machine routing, workspace diff return, and multi-agent ergonomics as ACP and MCP tooling matures.

The implementation described here corresponds to [commit bc73017](https://github.com/jackie-cqz/HarnessMesh/tree/bc73017dc527460c33e712d5223baec63a88a7b5) of [HarnessMesh](https://github.com/jackie-cqz/HarnessMesh).
