# Agent Stuffs

My personal [pi](https://pi.dev) package: extensions, skills, prompt templates, and themes I use across machines.

Items are tuned for my workflow and environment, so expect to adjust paths, credentials, or defaults before reusing them.

## Set up a new machine

[`setup.sh`](setup.sh) installs pi, pi-web, the third-party extensions and skills listed below, and this package. It skips anything already installed, so it is safe to re-run. It works on Linux, macOS, and Git Bash on Windows.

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

Restart pi or pi-web afterwards. Pi discovers resources from the conventional directories:

| Directory | Resource | Layout |
|---|---|---|
| [`extensions`](extensions) | Pi extensions | `name.ts`, or `name/` with `index.ts` or a `package.json` declaring `pi.extensions` |
| `skills` | Agent skills | `name/SKILL.md` plus helper scripts |
| `prompts` | Prompt templates (`/name`) | `name.md` |
| `themes` | Themes | `name.json` |

## Extensions

Third-party extensions are installed from upstream by `setup.sh`, so they keep receiving updates. If I start modifying one, it moves into this repo with attribution.

- [`remote-workspaces`](extensions/remote-workspaces) - `/remote` SSH workspaces: bind a session to a host in `~/.ssh/config` and run `read`, `write`, `edit`, `bash`, `grep`, `find`, `ls` and `!` commands there, with read-only `local_*` tools for this machine. English fork of [`@arnowei/pi-remote-workspaces`](https://github.com/buptweixin/pi-remote-workspaces) (MIT).
- [`mitsupi`](https://github.com/mitsuhiko/agent-stuff) - Armin Ronacher's package, filtered to a few extensions (`MITSUPI_EXTENSIONS` in `setup.sh`), such as `/answer`, `/btw`, and `/goal`. Its skills are listed under [Skills](#skills).
- [`pi-monet`](https://www.npmjs.com/package/pi-monet) - live browser canvas for HTML designs: `/design <request>`, Alt+click annotations sent back to the agent, version history. Screenshots need Chrome; without it, set `BROWSER_BIN` to Edge (`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`). Local-only (`127.0.0.1`, random port); serving it behind a hosted pi-web needs a fork (fixed port, `wss://` on HTTPS, no server-side browser open) plus Cloudflare Tunnel and Access.

## Skills

Third-party skills are installed from upstream by `setup.sh`, like the extensions above.

- [`resolving-merge-conflicts`](skills/resolving-merge-conflicts) - Resolve an in-progress git merge or rebase conflict by tracing each side's intent. Copied from [`mattpocock/skills`](https://github.com/mattpocock/skills) (MIT) after it was removed upstream.
- [`mattpocock/skills`](https://github.com/mattpocock/skills) - 24 skills, listed in `MATT_SKILLS` in `setup.sh`.
- [`vercel-labs/skills`](https://github.com/vercel-labs/skills) - `find-skills`.
- [`mitsupi`](https://github.com/mitsuhiko/agent-stuff) - a few skills from the same package as the extension, listed in `MITSUPI_SKILLS` in `setup.sh`. `summarize` and `uv` need [`uv`](https://docs.astral.sh/uv/).

## Also uses

- [pi](https://pi.dev) - the coding agent.
- [`@agegr/pi-web`](https://github.com/agegr/pi-web) - web UI for pi.

## Changelog

See [`CHANGELOG.md`](CHANGELOG.md). Bump `version` in `package.json` with each entry; pi shows new entries after an update.
