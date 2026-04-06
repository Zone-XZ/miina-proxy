#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if rg -n "http|https|ureq|reqwest|fetch|axios" src bin scripts README.md package.json -g '!scripts/audit-no-network.sh'; then
  echo "network-related code detected" >&2
  exit 1
fi

echo "no network-related code detected"
