# AGENTS.md

This repo is one pi package. Pi discovers resources by convention, so no `pi` manifest is needed in the root `package.json`:

- `extensions/name.ts`, or `extensions/name/` with `index.ts` or a `package.json` declaring `pi.extensions`
- `skills/name/SKILL.md`
- `prompts/name.md`
- `themes/name.json`

When adding or changing a resource:

- Add a one-line entry to the matching section of `README.md`.
- Add a `CHANGELOG.md` entry and bump `version` in the root `package.json` to match.
- Host-provided packages (`@earendil-works/pi-*`, `typebox`) go in `peerDependencies` with `"*"`, never `dependencies`.
- Keep LF line endings; some files contain scripts that run on remote Linux hosts.
- Credit and keep the license of anything forked from another project.
