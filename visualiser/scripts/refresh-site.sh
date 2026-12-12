#!/usr/bin/env bash
set -euo pipefail

REPO="antcompile/barhalioun-tree"
WORKFLOW="pages.yml"
SITE="https://barhalioun.com"
WAIT=1

for arg in "$@"; do
  case "$arg" in
    --no-wait) WAIT=0 ;;
    -h|--help)
      echo "Usage: $0 [--no-wait]"
      echo "Rebuilds $SITE from the Google Sheet now, instead of waiting for the daily run."
      echo "  --no-wait  start the update and return at once"
      exit 0
      ;;
    *) echo "Unknown option: $arg" >&2; exit 2 ;;
  esac
done

if ! command -v gh >/dev/null 2>&1; then
  echo "The GitHub command line tool (gh) is not installed: https://cli.github.com" >&2
  exit 1
fi

GH_TOKEN="$(gh auth token --user antcompile 2>/dev/null || true)"
if [ -z "$GH_TOKEN" ]; then
  echo "Not signed in to GitHub as antcompile. Run: gh auth login" >&2
  exit 1
fi
export GH_TOKEN

before="$(gh run list -R "$REPO" -w "$WORKFLOW" -L 1 --json databaseId --jq '.[0].databaseId // 0')"
gh workflow run "$WORKFLOW" -R "$REPO" --ref main
echo "Update started."

run=""
for _ in $(seq 1 20); do
  run="$(gh run list -R "$REPO" -w "$WORKFLOW" -L 1 --json databaseId --jq '.[0].databaseId // 0')"
  [ "$run" != "$before" ] && [ "$run" != "0" ] && break
  run=""
  sleep 3
done

if [ -z "$run" ]; then
  echo "Started, but the run is not listed yet. Follow it on https://github.com/$REPO/actions"
  exit 0
fi

url="https://github.com/$REPO/actions/runs/$run"
if [ "$WAIT" = 0 ]; then
  echo "Follow it on $url"
  exit 0
fi

echo "Waiting for it to finish (about 2 minutes): $url"
if gh run watch "$run" -R "$REPO" --exit-status --interval 10 >/dev/null; then
  echo "Done. $SITE is up to date (reload the page; the browser may keep the old copy for a minute)."
else
  echo "The update failed. Details: $url" >&2
  exit 1
fi
