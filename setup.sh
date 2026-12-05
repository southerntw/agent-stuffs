#!/usr/bin/env bash
# Set up pi, pi-web, third-party skills and packages, and this package on a new machine.
# Works on Linux, macOS and Git Bash on Windows. Safe to re-run: installed parts are skipped.
#
#   curl -fsSL https://raw.githubusercontent.com/southerntw/agent-stuffs/main/setup.sh | bash
#   ./setup.sh --local    # install this package from the local clone instead of git
set -euo pipefail

PACKAGE="git:github.com/southerntw/agent-stuffs"
if [[ "${1:-}" == "--local" ]]; then
  PACKAGE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
fi

# Third-party skills, installed from upstream so they keep receiving updates.
# Keep in sync with "Skills" in README.md.
MATT_SKILLS=(
  ask-matt code-review codebase-design diagnosing-bugs domain-modeling
  grill-me grill-with-docs grilling handoff implement
  improve-codebase-architecture prototype research setup-matt-pocock-skills tdd
  teach to-questionnaire to-spec to-tickets triage
  wait-what wayfinder wizard writing-for-agents
)
VERCEL_SKILLS=(find-skills)
PSTACK_SKILLS=(unslop)

# Resources loaded from mitsuhiko's mitsupi package; everything else in it stays off.
# Keep in sync with "Extensions" in README.md.
MITSUPI_EXTENSIONS=(answer btw goal todos unified-edit)
MITSUPI_SKILLS=(commit librarian native-web-search summarize update-changelog uv)

step() { printf '\n==> %s\n' "$*"; }
have() { command -v "$1" >/dev/null 2>&1; }

step "pi"
if have pi; then
  echo "already installed ($(pi --version 2>/dev/null || echo unknown))"
else
  case "$(uname -s)" in
    MINGW* | MSYS* | CYGWIN*) powershell -NoProfile -Command "irm https://pi.dev/install.ps1 | iex" ;;
    *) curl -fsSL https://pi.dev/install.sh | sh ;;
  esac
  export PATH="$HOME/.pi/agent/bin:$PATH"
  have pi || { echo "pi not on PATH; open a new shell and re-run." >&2; exit 1; }
fi

step "pi-web"
if have pi-web; then
  echo "already installed"
else
  have npm || { echo "npm not found; install Node.js 22.19+ and re-run." >&2; exit 1; }
  npm install -g @agegr/pi-web || {
    echo "Global npm install failed. Fix npm's global prefix permissions (or use sudo) and re-run." >&2
    exit 1
  }
fi

step "Skills: mattpocock/skills"
npx -y skills add mattpocock/skills -g -y -s "${MATT_SKILLS[@]}"

step "Skills: vercel-labs/skills"
npx -y skills add vercel-labs/skills -g -y -s "${VERCEL_SKILLS[@]}"

step "Skills: cursor/plugins (pstack)"
npx -y skills add cursor/plugins -g -y -s "${PSTACK_SKILLS[@]}"

step "pi-monet"
if pi list 2>/dev/null | grep -q "pi-monet"; then
  echo "already installed"
else
  pi install npm:pi-monet
fi

step "visual-explainer"
if pi list 2>/dev/null | grep -q "visual-explainer"; then
  echo "already installed"
else
  pi install npm:visual-explainer
fi

step "mitsupi"
# Re-installing is safe and keeps an existing filter. pi install has no filter
# flags, so write the filter into settings.json afterwards.
pi install npm:mitsupi
MITSUPI_EXTENSIONS="${MITSUPI_EXTENSIONS[*]}" MITSUPI_SKILLS="${MITSUPI_SKILLS[*]}" \
SETTINGS="${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/settings.json" node -e '
  const fs = require("fs");
  const file = process.env.SETTINGS;
  const settings = JSON.parse(fs.readFileSync(file, "utf8"));
  const list = (name, dir, ext) => process.env[name].split(" ").map((n) => `${dir}/${n}${ext}`);
  const entry = {
    source: "npm:mitsupi",
    extensions: list("MITSUPI_EXTENSIONS", "extensions", ".ts"),
    skills: list("MITSUPI_SKILLS", "skills", ""),
    prompts: [],
    themes: [],
  };
  settings.packages = (settings.packages ?? []).filter(
    (p) => (typeof p === "string" ? p : p.source) !== "npm:mitsupi",
  );
  settings.packages.push(entry);
  fs.writeFileSync(file, JSON.stringify(settings, null, 2) + "\n");
'
echo "filtered to: ${MITSUPI_EXTENSIONS[*]} | ${MITSUPI_SKILLS[*]}"

step "agent-stuffs pi package"
if pi list 2>/dev/null | grep -q "agent-stuffs"; then
  echo "already installed"
else
  pi install "$PACKAGE"
fi

step "Done"
echo "Restart pi / pi-web to load everything."
