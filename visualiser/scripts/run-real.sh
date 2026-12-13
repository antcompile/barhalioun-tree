#!/usr/bin/env bash
set -euo pipefail

usage() {
  echo "Usage: scripts/run-real.sh [--live | --local [path/to/workbook.xlsx]] [--skip-tests] [--no-open] [--check]"
  echo "--live (default): download the current workbook from its Google Sheets link"
  echo "--local: use a file on disk instead (default ../Barhalioun_Families.xlsx)"
  echo "--check: stop after the page and model answer (no browser, no waiting)"
  echo "Sheet id: env FAMILY_SHEET_ID, or the file test/fixtures/real/sheet-id.txt"
  echo "Port: set PORT (default 5173)"
}

xlsx=""
source_mode="live"
skip_tests=0
open_browser=1
check_only=0
for arg in "$@"; do
  case "$arg" in
    --skip-tests) skip_tests=1 ;;
    --no-open) open_browser=0 ;;
    --check) check_only=1; open_browser=0 ;;
    --live) source_mode="live" ;;
    --local) source_mode="local" ;;
    -h|--help) usage; exit 0 ;;
    *) xlsx="$arg"; source_mode="local" ;;
  esac
done

cd "$(dirname "$0")/.."
port="${PORT:-5173}"
real_dir="test/fixtures/real"
target="$real_dir/Barhalioun_Families.xlsx"
step() { printf '\n==> %s\n' "$1"; }
fail() { printf '\nFAILED: %s\n' "$1" >&2; exit 1; }

step "Checking tools"
command -v node >/dev/null || fail "Node.js is not installed (need version 22 or later)"
node_major="$(node -p 'process.versions.node.split(".")[0]')"
[ "$node_major" -ge 22 ] || fail "Node.js $node_major found, need 22 or later"
[ -d node_modules ] || npm install

mkdir -p "$real_dir"
if [ "$source_mode" = "live" ]; then
  step "Downloading the current workbook from Google Sheets"
  sheet_id="${FAMILY_SHEET_ID:-}"
  if [ -z "$sheet_id" ] && [ -f "$real_dir/sheet-id.txt" ]; then
    sheet_id="$(tr -d '[:space:]' < "$real_dir/sheet-id.txt")"
  fi
  [ -n "$sheet_id" ] || fail "no sheet id: put it in $real_dir/sheet-id.txt or set FAMILY_SHEET_ID, or run with --local"
  tmp="$target.download"
  is_xlsx() { [ -s "$tmp" ] && [ "$(head -c 2 "$tmp")" = "PK" ]; }
  curl -fsSL --max-time 120 -o "$tmp" "https://docs.google.com/spreadsheets/d/$sheet_id/export?format=xlsx" 2>/dev/null && is_xlsx \
    || curl -fsSL --max-time 120 -o "$tmp" "https://drive.google.com/uc?export=download&id=$sheet_id" \
    || { rm -f "$tmp"; fail "download failed (is the sheet still readable by link?). Run with --local to use the file on disk"; }
  is_xlsx || { rm -f "$tmp"; fail "download is not an xlsx file (the sheet may need sign-in). Run with --local"; }
  mv "$tmp" "$target"
  echo "Downloaded $(wc -c < "$target" | tr -d ' ') bytes"
else
  step "Copying the local workbook into $real_dir"
  xlsx="${xlsx:-../Barhalioun_Families.xlsx}"
  if [ -f "$xlsx" ]; then
    if [ "$(cd "$(dirname "$xlsx")" && pwd)/$(basename "$xlsx")" != "$(pwd)/$target" ]; then
      cp "$xlsx" "$target"
    fi
  elif [ ! -f "$target" ]; then
    fail "workbook not found at $xlsx (download it from Google Sheets as .xlsx)"
  fi
fi
echo "Using $target"

step "Reading the workbook"
npx tsx scripts/snapshot-from-xlsx.ts

step "Making the fake-name copy"
npx tsx scripts/pseudonymise.ts

step "Building the family model"
npx tsx scripts/build-model.ts

if [ "$skip_tests" -eq 0 ]; then
  step "Running all tests (real data included)"
  npx vitest run || fail "tests failed, see above"
fi

step "Building the page"
node build.mjs

step "Starting the local server on port $port"
REAL=1 PORT="$port" node build.mjs --serve &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null || true' EXIT INT TERM

url="http://127.0.0.1:$port"
for _ in $(seq 1 60); do
  curl -fsS -o /dev/null "$url/" 2>/dev/null && break
  sleep 0.5
done
curl -fsS -o /dev/null "$url/" || fail "page did not answer at $url"
curl -fsS "$url/vault.json" | grep -q '"keys"' || fail "vault.json did not load"
echo "Page and real model answer at $url"

[ "$check_only" -eq 1 ] && exit 0

if [ "$open_browser" -eq 1 ]; then
  if command -v open >/dev/null; then open "$url"
  elif command -v xdg-open >/dev/null; then xdg-open "$url"
  fi
fi

printf '\nReady: %s\nTry: open a family, search a name, open a person, switch to Arabic.\nPress Ctrl+C to stop.\n' "$url"
wait "$server_pid"
