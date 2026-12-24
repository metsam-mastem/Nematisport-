#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ARTIFACT="${1:-${HOME}/storage/downloads/nematisport-local-runtime-linux-arm64.tar.gz}"
RUNTIME_DIR="${HOME}/.local/share/nematisport/runtime"
if [ ! -s "${ARTIFACT}" ]; then
  echo "Runtime archive not found: ${ARTIFACT}"
  echo "Download the GitHub Actions artifact, extract its ZIP, then pass the .tar.gz path to this script."
  exit 1
fi
mkdir -p "${RUNTIME_DIR}"
tar -xzf "${ARTIFACT}" -C "${RUNTIME_DIR}"
if [ ! -s "${RUNTIME_DIR}/server.js" ]; then echo "Archive is not a valid Next.js standalone runtime."; exit 1; fi
echo "Installed local runtime: ${RUNTIME_DIR}"
