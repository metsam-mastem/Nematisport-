#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
PROJECT_DIR="${HOME}/projects/Nematisport-"
ARTIFACT_DIR="${HOME}/.local/share/nematisport/artifacts"
RUNTIME_DIR="${HOME}/.local/share/nematisport/runtime"
if [ ! -f "${PROJECT_DIR}/package.json" ]; then echo "Clone Nematisport- into ~/projects first."; exit 1; fi
proot-distro login debian --bind "${HOME}:${HOME}" -- bash -lc "
set -euo pipefail
cd '${PROJECT_DIR}'
export NEMATISPORT_DB_PATH='${HOME}/.local/share/nematisport/nematisport.sqlite'
export LOCAL_LLM_BASE_URL='http://127.0.0.1:8081/v1'
export LOCAL_LLM_MODEL='Qwen3-0.6B-Q4_K_M'
if [ ! -d node_modules ]; then npm install; fi
npm test
npm run typecheck
npm run build
mkdir -p .next/standalone/.next/static .next/standalone/public
cp -a .next/static/. .next/standalone/.next/static/
cp -a public/. .next/standalone/public/
mkdir -p '${ARTIFACT_DIR}' '${RUNTIME_DIR}'
cp -a .next/standalone/. '${RUNTIME_DIR}/'
tar -czf '${ARTIFACT_DIR}/nematisport-local-runtime-arm64.tar.gz' -C .next/standalone .
sha256sum '${ARTIFACT_DIR}/nematisport-local-runtime-arm64.tar.gz' > '${ARTIFACT_DIR}/nematisport-local-runtime-arm64.tar.gz.sha256'
"
echo "Runtime artifact: ${ARTIFACT_DIR}/nematisport-local-runtime-arm64.tar.gz"
