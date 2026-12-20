#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/Mini8085C-Submission.zip"
cd "$ROOT"
rm -f "$OUT"
zip -r "$OUT" . \
  -x 'frontend/node_modules/*' \
  -x 'frontend/dist/*' \
  -x '**/__pycache__/*' \
  -x '**/.pytest_cache/*' \
  -x '.pytest_cache/*' \
  -x '.pytest_cache/**' \
  -x '**/.venv/*' \
  -x '**/venv/*' \
  -x '**/.dev/*' \
  -x '*.DS_Store' \
  -x '.DS_Store' \
  -x '**/.DS_Store' \
  -x '**/__MACOSX/*' \
  -x '**/*.pyc' \
  -x '.git/*' \
  -x 'Mini8085C-Submission.zip'
echo "Wrote $OUT"
unzip -l "$OUT" | wc -l
