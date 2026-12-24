#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ROOT="${HOME}/.local/share/nematisport"; MODEL="${ROOT}/models/Qwen_Qwen3-0.6B-Q4_K_M.gguf"
SERVER="${HOME}/src/llama.cpp/build/bin/llama-server"; PID_FILE="${ROOT}/llama-server.pid"; LOG_FILE="${ROOT}/llama-server.log"
if [ ! -x "${SERVER}" ] || [ ! -s "${MODEL}" ]; then echo "Run npm run local:ai:install first."; exit 1; fi
mkdir -p "${ROOT}"
if [ -f "${PID_FILE}" ] && kill -0 "$(cat "${PID_FILE}")" 2>/dev/null; then echo "llama.cpp already running."; exit 0; fi
nohup "${SERVER}" --model "${MODEL}" --host 127.0.0.1 --port 8081 --ctx-size 4096 --threads 4 --n-predict 1024 >"${LOG_FILE}" 2>&1 &
echo $! > "${PID_FILE}"; sleep 2
if ! kill -0 "$(cat "${PID_FILE}")" 2>/dev/null; then echo "llama.cpp failed; inspect ${LOG_FILE}"; exit 1; fi
echo "llama.cpp ready at http://127.0.0.1:8081"
