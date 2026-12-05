# remote-workspaces

SSH remote workspaces for pi and pi-web. Once a session is bound to a workspace, the built-in
`read`, `write`, `edit`, `bash`, `grep`, `find`, `ls` tools and `!` commands run on the remote host.
Read-only `local_read`, `local_ls`, `local_find`, `local_grep` tools stay available for the local machine.

Fork of [`@arnowei/pi-remote-workspaces`](https://github.com/buptweixin/pi-remote-workspaces) 0.6.0 (MIT),
with the UI translated from Chinese to English and the PI-Desktop plugin and CLI removed.
See `LICENSE` and `THIRD_PARTY_NOTICES.md`.

## Requirements

- Local: Node.js >= 22.19, system OpenSSH (`ssh`), hosts defined in `~/.ssh/config`.
- Remote: Linux/macOS with Python 3.8+ and `bash`. `rg` (ripgrep) recommended, `git` for the Git panel.
- Key-based SSH login. The extension uses `BatchMode=yes`, so password prompts fail.
  Run `ssh <alias>` once in a terminal to accept the host key.

## Usage

| Command | Action |
|---|---|
| `/remote` | Menu: add, bind, switch, settings |
| `/remote use <id>` | Bind this session to a saved workspace |
| `/remote local` | Unbind, back to local tools |
| `/remote test` | Check connection and Python / Git / ripgrep |
| `/remote hosts` | Reload SSH config hosts |
| `/remote files` | Browse and edit remote files (pi-web) |
| `/remote git` | Remote Git status and diffs |

Workspaces are stored in `~/.pi/agent/remote.json`; session bindings in `~/.pi/agent/remote-sessions.json`.
