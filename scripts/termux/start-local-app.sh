#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
PROJECT_DIR="${HOME}/projects/Nematisport-"
if [ ! -f "${PROJECT_DIR}/package.json" ]; then echo "Clone Nematisport- into ~/projects first."; exit 1; fi
if ! command -v proot-distro >/dev/null 2>&1; then echo "Install proot-distro and run install-local-app-runtime.sh first."; exit 1; fi
proot-distro login debian --bind "${HOME}:${HOME}" -- bash -lc '
set -euo pipefail
cd "'" ${PROJECT_DIR} "'"
export NEMATISPORT_DB_PATH="'" ${HOME} "'/.local/share/nematisport/nematisport.sqlite"
export LOCAL_LLM_BASE_URL="http://127.0.0.1:8081/v1"
export LOCAL_LLM_MODEL="Qwen3-0.6B-Q4_K_M"
if ! command -v node >/dev/null 2>&1; then echo "Node.js 22 is not installed inside Debian."; exit 1; fi
if [ ! -d node_modules ]; then npm install; fi
exec npm run dev -- --hostname 127.0.0.1
'
