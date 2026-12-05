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

`setup.sh` installs third-party extensions from upstream, so they keep receiving updates. If I start to modify one, I move it into this repo and credit the source.

- [`remote-workspaces`](extensions/remote-workspaces). The `/remote` command binds a session to a host in `~/.ssh/config`. The `read`, `write`, `edit`, `bash`, `grep`, `find`, `ls`, and `!` commands then run on that host, and read-only `local_*` tools reach this machine. It is an English fork of [`@arnowei/pi-remote-workspaces`](https://github.com/buptweixin/pi-remote-workspaces), under the MIT license.
- [`mitsupi`](https://github.com/mitsuhiko/agent-stuff). Armin Ronacher's package. `MITSUPI_EXTENSIONS` in `setup.sh` picks which extensions load, such as `/answer`, `/btw`, and `/goal`. Its skills appear under [Skills](#skills).
- [`pi-monet`](https://www.npmjs.com/package/pi-monet). A live browser canvas for HTML designs. `/design <request>` starts a design, Alt+click sends annotations back to the agent, and the canvas keeps a version history. Screenshots need Chrome. Without Chrome, set `BROWSER_BIN` to Edge at `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`. The canvas listens only on `127.0.0.1` with a random port. To serve it behind a hosted pi-web, you need a fork with a fixed port, `wss://` on HTTPS, and no browser opened on the server, plus Cloudflare Tunnel and Access.

## Skills

`setup.sh` installs third-party skills from upstream, the same way as the extensions.

- [`resolving-merge-conflicts`](skills/resolving-merge-conflicts). Resolves an in-progress git merge or rebase conflict by tracing the intent of each side. I copied it from [`mattpocock/skills`](https://github.com/mattpocock/skills), under the MIT license, after Matt Pocock removed it upstream.
- [`mattpocock/skills`](https://github.com/mattpocock/skills). 24 skills, listed in `MATT_SKILLS` in `setup.sh`.
- [`vercel-labs/skills`](https://github.com/vercel-labs/skills). The `find-skills` skill.
- [pstack](https://github.com/cursor/plugins/tree/main/pstack). Lauren Tan's skills from `cursor/plugins`, listed in `PSTACK_SKILLS` in `setup.sh`. The list holds `unslop`, which cuts AI tells from writing. Run it with `/skill:unslop`.
- [`mitsupi`](https://github.com/mitsuhiko/agent-stuff). Skills from the same package as the extension, listed in `MITSUPI_SKILLS` in `setup.sh`. The `summarize` and `uv` skills need [`uv`](https://docs.astral.sh/uv/).

## Also uses

- [pi](https://pi.dev). The coding agent this package extends.
- [`@agegr/pi-web`](https://github.com/agegr/pi-web). A web UI for pi.

## Changelog

See [`CHANGELOG.md`](CHANGELOG.md). Bump `version` in `package.json` with each entry. Pi shows new entries after an update.
