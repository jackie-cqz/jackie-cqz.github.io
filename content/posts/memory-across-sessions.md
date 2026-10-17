---
{
  "slug": "memory-across-sessions",
  "title": "An agent's memory should outlive its session",
  "date": "2026-10-17",
  "topic": "Agent memory",
  "summary": "A closer look at prompt capture, durable context, and fresh-session recall through the PowerContext integration for ZCode.",
  "source": "https://github.com/oceanbase/powercontext/pull/1752",
  "sourceLabel": "PowerContext · PR #1752"
}
---

A useful test for an agent memory integration is simple: close the conversation, open another one, and ask the agent to continue. The interesting question is whether the new session can recover the right context, with a connection to where that context came from.

This note examines the ZCode integration introduced in PowerContext PR #1752. The implementation and validation details below come from that merged change. The architectural observations are a reading of that work, rather than a claim about every agent framework.

## Capture is only the first step

The integration uses a `UserPromptSubmit` hook to capture project prompts as PowerContext Sources. A Source records the material that later memory can refer to. Capturing a prompt does not, by itself, demonstrate that an agent can remember it in a future conversation.

The useful end-to-end chain is longer:

```text
Project prompt
    -> captured Source
    -> generated Memory
    -> a new session in the same Scope
    -> relevant context recalled
```

Each transition deserves its own check. A working hook can coexist with a disconnected memory service. A generated memory can exist in a different Scope from the one the next session uses. A recall result without its Source leaves less evidence for understanding why it was returned.

## One integration, two access paths

ZCode needs both automatic capture and explicit access to PowerContext operations. The change combines a prompt hook, an MCP declaration, and a project-context skill in one plugin. Setup keeps the hook and MCP connection on the same Server URL.

That shared endpoint reduces a common configuration problem: two parts of an apparently single integration talking to different services. It also makes installation easier to inspect. The added `setup zcode` and `doctor zcode` commands address installation and diagnostics while preserving unrelated user settings.

The general lesson is that installation behavior belongs to the integration's design. Correct runtime code is harder to trust when setup silently replaces a user's existing configuration.

## Treat a handoff as structured state

The PR also preserves nullable Handoff carrier fields in the MCP input schema. That allows an initially prepared Handoff to be continued and committed without rewriting its representation.

This is a small schema detail with a larger consequence. If an intermediate tool silently drops fields or changes which values are accepted, the next step receives a different state from the one the previous step produced. A handoff should retain its contract across tool boundaries, including fields whose value is explicitly null.

## Verify the journey, not just the plugin

The PR records validation for the open-source ZCode CLI and the official Windows desktop edition. Its checks include capture, memory generation, fresh-session recall, and MCP Memory and Handoff operations. It also records a remote HTTPS connection through an SSH port forward with a trusted private CA and Bearer authentication.

Those observations have limits. The integration was introduced as an experimental community integration; direct HTTPS ingress and other official desktop versions were not validated in that change. A successful test through one connection path should not become a claim that all deployment paths work.

For an agent memory system, the strongest evidence follows the same piece of work across the boundary that memory is meant to bridge: from one conversation to the next.

## Source

- [Merged ZCode integration and its validation record](https://github.com/oceanbase/powercontext/pull/1752)
- [PowerContext project](https://github.com/oceanbase/powercontext)
