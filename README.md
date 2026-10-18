# Field Notes — jackie-cqz.github.io

A bilingual technical blog about agent memory, developer tools, privacy computing, and motion control. English pages retain their original URLs; Chinese pages live under `/zh/`. Every page has a paired language switch, and the homepage remembers explicit language choices. It uses the GitHub handle as its public identity. Internship experience, contributions, and the two personal projects live on the About page.

## Write a note

1. Add an English Markdown file to `content/posts/` and its Chinese translation with the same filename to `content/posts/zh/`.
2. Start with JSON front matter enclosed by lines containing `---`. Use an existing note as a template. Required fields: `slug`, `title`, `date` (`YYYY-MM-DD`), `topic`, and `summary`. For implementation references, supply `sources`, an array of `{ "url": "https://...", "label": "PR #..." }` objects. The older single `source` / `sourceLabel` form is also accepted.
3. Keep `slug`, `date`, source URLs, and heading structure identical between translations; translate the title, summary, topic label, and Markdown body. Heading IDs are shared so article anchors survive language switching. Run `node scripts/build.mjs` to regenerate both languages, RSS feeds, sitemap, and 404 pages.
4. Preview the result with `python -m http.server 4174 --bind 127.0.0.1` and open `http://127.0.0.1:4174`.
5. Commit the Markdown source and generated files together. GitHub Pages serves the root of `main`.

Node.js 20+ is sufficient; there are no package dependencies or remote assets. The small Markdown renderer supports paragraphs, second/third-level headings, unordered lists, quoted prompts, simple pipe tables, fenced code, inline code, bold text, and HTTPS links. Raw HTML is escaped. Tables scroll within their reading column on narrow screens.

## Layout and behavior

- `scripts/build.mjs`: shared page templates, source validation, Markdown renderer, and feed generation.
- `scripts/i18n.mjs`: English and Chinese interface text.
- The About page places a bilingual Z.ai internship card before open-source contributions, highlighting work on the AutoClaw agent harness with official BigModel, Z.ai Chat, and AutoClaw links. No internship dates or unprovided performance claims are added. A sidebar navigation links to experience, contributions, and projects.
- `content/topics.json`: ordered peer topics with stable query IDs and paired labels. Article topic names must match the catalog; sidebar counts and filters use this order.
- `content/contributions.json`: bilingual PowerContext and LoopX contribution summaries and upstream PR metadata. Both About pages render simple `PR #number` links in a wrapping horizontal row. Per-PR descriptions, statuses, counts, and snapshot text are omitted from the page.
- `styles.css`: responsive reading layouts, light/dark themes, and print styles.
- `script.js`: local search, topic filtering, theme preferences, and code-copy controls.
- `index.html`, `archive.html`, `about.html`, `posts/*/index.html`: generated, complete HTML. Reading and navigation work without JavaScript.
- `subscribe.html`: visitor-facing RSS guide with a copyable feed address; visible RSS links go here.
- `feed.xml`, `sitemap.xml`, `robots.txt`, `404.html`: generated discovery and fallback files. Feed autodiscovery still points directly to the XML.

Search matches both languages' article titles, summaries, topics, and body text locally. Topic IDs remain stable between languages. The language switch preserves the current page, query, and article anchor; explicit choices are saved as `blog-language`. A return visit to the root homepage uses the saved choice, while explicit language-specific article links retain their language. Static links and Chinese content work without JavaScript.

`/feed.xml` stays English; `/zh/feed.xml` contains Chinese summaries and article URLs. Each language's subscription page and RSS autodiscovery use the matching feed. Canonical URLs and language alternates identify each version for search engines. Theme preferences reuse `portfolio-theme`. There are no analytics, comment accounts, external fonts, or tracking scripts.

The ZCode article follows the approved narrative rewrite: project context, the Hook/MCP/Skill integration layers, prompt capture and recall, Windows installation, fresh-task verification, and Handoff. It preserves the original `memory-across-sessions` URLs, October 17 date, Agent memory topic, and implementation references to PowerContext PRs #1752, #1814, and #1850. Both Source processing and Memory generation schedules are shown. Recorded host acceptance is distinguished from new verification; setup commands were checked against documentation rather than rerun during publication. No personal contact information or legal name is included.

The September 22 Jev article is a first-person project note with inline links to TypeSafe's launch/docs and the corresponding `dsh-jev-plugin` source snapshot. It has a complete Chinese/English pair and does not use the PR-based article badge.

The October 15 encrypted-navigation article adapts the supplied technical guide around the K2 recovered / original trial1 candidate. Numerical results are attributed to that candidate's recorded local FHE simulation. The article distinguishes simulation, ciphertext correctness, navigation quality, and production-service/security claims; it does not publish local report paths or invent a public source repository.

## Update contributions and projects

Search upstream PRs with `repo:oceanbase/powercontext is:pr author:jackie-cqz` and `repo:loopx-project/loopx is:pr author:jackie-cqz`, including every result page. Read each PR's detail to distinguish merged from closed without merging, then update `content/contributions.json`, both translated descriptions, and `checkedAt`. These are dated snapshots, not live counters. Keep open proposals separate from delivered behavior in the descriptions.

To remove an article, delete its paired Markdown files and the generated English/Chinese `posts/<slug>/index.html`, then rebuild the site. A deployment based on an existing Git tree must include those file deletions, as well as regenerated indexes, related links, feeds, and sitemap.

AgentMeld copy in `scripts/i18n.mjs` follows its current README: a Pi-powered, local-first group-chat workspace for AI coding teams, with consultation, confirmed handoffs, and task coordination as needed. Both the short sidebar copy and the About project card use that description.

The Motion control topic contains two bilingual notes adapted from supplied project documents: VLM/VLA manipulation (June 1) and wheeled-leg PPO control (March 20). Model references link to original publications and upstream projects. The notes distinguish configuration, recorded training results, integration work, and future evaluation; illustrative code is labeled and local document paths are omitted. Related notes prefer the same topic.

The July 3 AgentMeld article expands the author's evidence-driven context design into a bilingual engineering note under Agent memory. Implementation references are pinned to AgentMeld commit `9f2cfcf3d0b962acdd98dd80f0a9729e64075f23`. It distinguishes eligibility from ranking, active facts from trust, packed metadata from rendered input and artifact reads, and mechanism tests from comparative performance evidence. The Todo package is illustrative, and current retrieval/rendering and budget limitations are explicit.

Licensed under the repository's existing AGPL-3.0 license; see `LICENSE`.
