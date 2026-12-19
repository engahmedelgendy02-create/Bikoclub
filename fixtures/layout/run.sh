#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
d=$(mktemp -d)
trap 'if [[ -n ${pid:-} ]]; then kill "$pid" 2>/dev/null || true; fi; rm -rf "$d"' EXIT
node_modules/.bin/esbuild worker/club-layout.ts --bundle --platform=node --format=esm --outfile="$d/bundled-worker.mjs" >/dev/null
python3 - "$d/bundled-worker.mjs" <<'PY'
from pathlib import Path
import re,sys
p=Path(sys.argv[1]);s,n=re.subn(r'(?:var|const) owner = "[^"]+";', 'var owner = "owner@example.invalid";',p.read_text())
assert n==1
p.write_text(s)
PY
cp fixtures/layout/serve-fixture.mjs "$d/"
FIXTURE_OWNER=owner@example.invalid node "$d/serve-fixture.mjs" >"$d/server.log" 2>&1 &
pid=$!
for a in $(seq 1 30); do curl -fsS http://127.0.0.1:8341/api/club-layout/v1 >/dev/null 2>&1 && break; sleep .2; done
python3 fixtures/layout/mobile.py
