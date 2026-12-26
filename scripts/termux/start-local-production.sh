#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
RUNTIME_DIR="${HOME}/.local/share/nematisport/runtime"
if [ ! -f "${RUNTIME_DIR}/server.js" ]; then echo "Install the ARM64 runtime artifact or run scripts/termux/build-local-app.sh first."; exit 1; fi
proot-distro login debian --bind "${HOME}:${HOME}" -- bash -lc "
set -euo pipefail
cd '${RUNTIME_DIR}'
export HOSTNAME='127.0.0.1'
export PORT='3000'
export NEMATISPORT_DB_PATH='${HOME}/.local/share/nematisport/nematisport.sqlite'
exec node server.js
"
