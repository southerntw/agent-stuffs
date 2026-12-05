# agent-stuffs

My personal [pi](https://pi.dev) package. It holds the extensions, skills, prompt templates, and themes I use across machines.

I tuned these items for my workflow and environment. Expect to adjust paths, credentials, or defaults before you reuse them.

## Set up a new machine

[`setup.sh`](setup.sh) installs pi, pi-web, the third-party extensions and skills listed below, and this package. It skips anything already installed, so you can run it again safely. It works on Linux, macOS, and Git Bash on Windows.

```bash
curl -fsSL https://raw.githubusercontent.com/southerntw/agent-stuffs/main/setup.sh | bash
# or from a clone, installing this package from the clone instead of git:
./setup.sh --local
```

## Install only this package

```bash
pi install git:github.com/southerntw/agent-stuffs
# or from a local clone, so edits apply on restart or /reload:
pi install /path/to/agent-stuffs
```

Restart pi or pi-web afterwards. Pi finds resources in these directories:

| Directory | Resource | Layout |
|---|---|---|
| [`extensions`](extensions) | Pi extensions | `name.ts`, or `name/` with `index.ts` or a `package.json` that declares `pi.extensions` |
| `skills` | Agent skills | `name/SKILL.md` plus helper scripts |
| `prompts` | Prompt templates, run as `/name` | `name.md` |
| `themes` | Themes | `name.json` |

## Extensions

- [`remote-workspaces`](extensions/remote-workspaces): English fork of [`@arnowei/pi-remote-workspaces`](https://github.com/buptweixin/pi-remote-workspaces) (MIT). Runs a session's tools on an SSH host.
- [`mitsupi`](https://github.com/mitsuhiko/agent-stuff): Armin Ronacher's package extensions. Adds `/answer`, `/btw`, `/goal`, todos, and a patch-style `edit`.
- [`pi-monet`](https://www.npmjs.com/package/pi-monet): A live browser canvas for HTML design. Lets the agent draft UI mockups you can view and annotate.

## Skills

- [`resolving-merge-conflicts`](skills/resolving-merge-conflicts): Resolves git merge and rebase conflicts. Copied from [`mattpocock/skills`](https://github.com/mattpocock/skills) (MIT) after it was removed upstream.
- [`mattpocock/skills`](https://github.com/mattpocock/skills): Matt Pocock's skills. Engineering workflows such as TDD, debugging, code review, and planning.
- [`vercel-labs/skills`](https://github.com/vercel-labs/skills): Vercel's `find-skills`. Finds and installs new skills.
- [pstack](https://github.com/cursor/plugins/tree/main/pstack): Lauren Tan's skills, including `unslop`. Cuts AI tells from writing.
- [`mitsupi`](https://github.com/mitsuhiko/agent-stuff): Armin Ronacher's package skills. Git commits, changelogs, web search, document summaries, and Python with `uv`.
- [`visual-explainer`](https://github.com/nicobailon/visual-explainer): Nico Bailon's skill and `visual_explainer` tool. Renders diagrams, diff and plan reviews, slide decks, and data tables as HTML pages.

## Also uses

- [pi](https://pi.dev): The coding agent.
- [`@agegr/pi-web`](https://github.com/agegr/pi-web): A web UI for pi.

## Changelog

See [`CHANGELOG.md`](CHANGELOG.md). Bump `version` in `package.json` with each entry. Pi shows new entries after an update.
