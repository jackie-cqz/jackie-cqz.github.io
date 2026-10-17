---
{
  "slug": "provider-identity",
  "title": "A model picker is also a boundary",
  "date": "2026-10-17",
  "topic": "Developer tools",
  "summary": "Why a provider catalog needs a clear distinction between base configuration and plugin-owned models, in both desktop and CLI interfaces.",
  "source": "https://github.com/esengine/DeepSeek-Reasonix/pull/8097",
  "sourceLabel": "DeepSeek-Reasonix · PR #8097"
}
---

A model picker looks like presentation code: collect available models, group them, and render a list. But the grouping can express something important about the system. A model supplied by a plugin and a model supplied by base configuration have different origins, even when they appear in the same combined catalog.

This note follows the fix in DeepSeek-Reasonix PR #8097. That change keeps ordinary providers out of a synthetic plugin group without hiding real plugin models.

## The catalog and the presentation are different

The bug involved unnamespaced, configuration-backed provider descriptors appearing in a `PLUGIN` group. The combined catalog was useful for discovery, but membership in that catalog was insufficient to establish plugin ownership.

A UI that treats every discovered entry as a plugin entry loses that distinction. The result is confusing even when model execution still works: the interface describes a provider as belonging to an extension when it does not.

The fix retains real references in the `plugin/<owner>/...` namespace and filters out base descriptors from the plugin group. The relevant question becomes where an entry belongs, rather than whether the entry exists anywhere in the catalog.

## Apply the rule to every consumer

The change covers both the Desktop model picker and the CLI `/model` picker. This matters because a boundary implemented in only one interface is easy to mistake for a rendering preference.

```text
Merged provider catalog
    |-- base descriptors --> base-provider presentation
    `-- plugin references --> plugin presentation

Consumers: Desktop and CLI
```

The diagram is a conceptual explanation of the separation, not the implementation's literal data structure. The same ownership rule should remain true wherever the combined catalog is presented.

## Test exclusion and retention together

A filter test that checks only removal can reward an implementation that removes everything. The important regression cases work in pairs:

- Base-provider descriptors do not appear in the plugin group.
- Real plugin references remain discoverable.
- Configuration-backed models remain usable without being duplicated by the grouping logic.

PR #8097 includes focused CLI and Desktop model-catalog coverage. Its verification record also includes checks that plugin model selections reach the execution path. The boundary is therefore checked against both presentation and continued use.

## Keep the scope of the fix clear

The PR describes the change as catalog filtering. It does not change provider requests, system prompts, tool schemas, or cache prefixes. Keeping that scope explicit makes it easier to review a small fix without attributing unrelated behavior to it.

The wider engineering observation is that identity should survive aggregation. Combining entries for discovery does not erase the distinctions that downstream consumers need.

## Source

- [Merged provider-grouping fix and regression checks](https://github.com/esengine/DeepSeek-Reasonix/pull/8097)
- [DeepSeek-Reasonix project](https://github.com/esengine/DeepSeek-Reasonix)
