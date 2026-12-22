# Skill distribution

## Purpose

How the Liquid Glass rules and snippets reach end users' coding agents: the skill, its
references, the per-agent adapters, the install paths and the universal prompt.

## Key files

| File | Read by | Role |
|---|---|---|
| `skills/liquid-glass/SKILL.md` | Claude Code, Gemini CLI, Codex (as a skill) | The full rule set and snippet index |
| `skills/liquid-glass/references/design-principles.md` | The skill, on demand | Optical background and variant table |
| `skills/liquid-glass/examples/*.html` | The skill, the landing's Examples section, humans | Whole screens that combine components; versioned like the snippets |
| `skills/liquid-glass/references/frameworks.md` | The skill and the adapters, in framework projects | `init`, `detach`, `select`, the events, state ownership, SSR, React and Vue examples |
| `skills/liquid-glass/snippets/*` | The skill, and humans copying code | The components ([components.md](components.md)) |
| `agents/AGENTS.md` | Codex, and any agent reading `AGENTS.md` in the user's repo | Condensed rules as one `##` section, appended to the user's `AGENTS.md`; points to the skill in `.agents/skills/` |
| `agents/cursor-rule.mdc` | Cursor (`.cursor/rules/`) | Condensed rules with globs; points to the skill in `.cursor/skills/` |
| `agents/copilot-instructions.md` | Copilot (`.github/instructions/`) | Condensed rules with `applyTo`; points to the skill in `.github/skills/` |
| `agents/windsurf-rule.md` | Windsurf (`.windsurf/rules/`) | Condensed rules; points to the skill in `.windsurf/skills/` |
| `README.md` | Humans | Install commands and the universal prompt |
| `site/index.html` (`AGENTS`, `PROMPT`) | Visitors | The same install commands and prompt |

`agents/AGENTS.md` is a file users copy into their project. The root `AGENTS.md` instructs
agents developing this repository. They are unrelated.

## Flow

1. The user installs with `npx skills add jcm-developer/liquid-glass-components` (Claude Code,
   Gemini CLI), runs the manual block for their agent, or pastes the universal prompt into any
   agent. Every manual block clones the repository to `/tmp/lgc`, copies the
   `skills/liquid-glass` folder into the agent's skills folder and, for Cursor, Copilot,
   Windsurf and Codex, the adapter into its rules location, then removes the clone. It never
   assumes the user is inside a clone of this repository.
2. The agent reads `SKILL.md`, or its adapter, which names where the skill is installed and
   what to read there (`SKILL.md`, `catalog.json`, the component's stylesheet and `usage/`
   files), then the snippets it needs.
3. It copies `tokens.css`, the component snippets and, for refraction and behaviours,
   `liquid-glass.js` into the user's project, then writes the markup for that project:
   docblock markup is a reference (classes, ARIA and `data-*` hooks are the contract; labels,
   links and icons are placeholders). `SKILL.md` says so in "Snippets are references".

## Invariants

- `SKILL.md`, `references/design-principles.md` and every adapter state the same rules. The
  adapters are condensed, never contradictory.
- The universal prompt is identical in `README.md` and `PROMPT` in `site/index.html`;
  `check-docs.mjs` compares them.
- Install commands are identical in `README.md` and `AGENTS` in `site/index.html`, and every
  adapter names the folder its install block copies the skill into; `check-docs.mjs`
  enforces both (`INSTALL_KEYS`, `ADAPTER_SKILL_DIRS`).
- Every adapter carries the same "Choosing a component" and "Backdrop and refraction" sections
  and states each core rule of `SKILL.md`; `check-docs.mjs` looks for one term per rule
  (`ADAPTER_TERMS`). A new core rule adds its term there and its line to every adapter.
- `SKILL.md` lists every snippet; `check-docs.mjs` enforces it.

## Gotchas

- An adapter alone is not enough: rules without the skill folder leave the agent no class
  contract, so it hand-writes the glass. Install blocks copy both.
- `AGENTS.md` usually already exists in the user's project. The Codex block appends the
  adapter (`cat >> AGENTS.md`) and the universal prompt says to append, never replace; so
  `agents/AGENTS.md` is written as one `##` section with `###` subsections and says nothing
  about the user's own build.
- Agents follow instructions literally. Wording such as "use it as written" made them paste
  the docblock placeholders ("Library", "Edit") and pick `glass-nav-bar` for a website
  header. Keep the reference framing and the component chooser in `SKILL.md`.

- Adapters embed a short CSS example. When the material changes, update those examples too;
  a stale example teaches the old look.
- `SKILL.md` front matter (`name`, `description`) decides when agents load the skill. Keep the
  description about when to use it, not about how it works.

## Related

- [components.md](components.md): what the snippets must contain.
- [../decisions.md](../decisions.md): D2, D3, D9.
