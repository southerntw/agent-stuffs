# Agent Stuffs

My personal [pi](https://pi.dev) package: extensions, skills, prompt templates, and themes I use across machines.

Items are tuned for my workflow and environment, so expect to adjust paths, credentials, or defaults before reusing them.

## Install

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

- [`remote-workspaces`](extensions/remote-workspaces) - `/remote` SSH workspaces: bind a session to a host in `~/.ssh/config` and run `read`, `write`, `edit`, `bash`, `grep`, `find`, `ls` and `!` commands there, with read-only `local_*` tools for this machine. English fork of [`@arnowei/pi-remote-workspaces`](https://github.com/buptweixin/pi-remote-workspaces) (MIT).

## Changelog

See [`CHANGELOG.md`](CHANGELOG.md). Bump `version` in `package.json` with each entry; pi shows new entries after an update.
