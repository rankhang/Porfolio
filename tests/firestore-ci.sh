#!/usr/bin/env bash
set -euo pipefail

jar=$(mktemp)
trap 'rm -f "$jar"' EXIT
curl -fsSL --retry 3 https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v1.19.8.jar -o "$jar"
echo "9d43599ed6151199e8d604dc87fac51218e49e5f3a48519b1ae560bbe5e3382d  $jar" | sha256sum -c -

java -jar "$jar" --host 127.0.0.1 --port 8580 --project_id demo-portfolio --rules firestore.rules &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; rm -f "$jar"' EXIT
for attempt in {1..30}; do
  kill -0 "$pid"
  if curl -fs http://127.0.0.1:8580/ >/dev/null; then
    npm run test:firestore
    exit 0
  fi
  sleep 1
done
echo 'Firestore emulator failed to start' >&2
exit 1
