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

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/): `type(scope): summary`.

- Types: `feat`, `fix`, `docs`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `style`, `revert`.
- Scope: the resource or area touched, e.g. `remote-workspaces`, `skills`, `repo`. Omit it for repo-wide changes.
- Summary: imperative mood, lowercase, no trailing period, at most 72 characters.
- Body (optional): why the change was made, wrapped at 72 characters, after a blank line.
- Breaking changes: add `!` after the type or scope and a `BREAKING CHANGE:` footer.

Examples:

```
feat(remote-workspaces): add /remote sync command
fix(remote-workspaces): quote paths with spaces in remote bash
docs: list skills in README
chore(repo): force LF line endings
```
