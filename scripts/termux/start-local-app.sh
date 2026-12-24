#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
PROJECT_DIR="${HOME}/projects/Nematisport-"
if [ ! -f "${PROJECT_DIR}/package.json" ]; then echo "Clone Nematisport- into ~/projects first."; exit 1; fi
cd "${PROJECT_DIR}"
export NEMATISPORT_DB_PATH="${HOME}/.local/share/nematisport/nematisport.sqlite"
export LOCAL_LLM_BASE_URL="http://127.0.0.1:8081/v1"
export LOCAL_LLM_MODEL="Qwen3-0.6B-Q4_K_M"
if [ ! -d node_modules ]; then npm install; fi
npm run local:ai:start
exec npm run dev -- --hostname 127.0.0.1
