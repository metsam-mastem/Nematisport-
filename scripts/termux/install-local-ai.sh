#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ROOT="${HOME}/.local/share/nematisport"; SRC="${HOME}/src/llama.cpp"; MODEL_DIR="${ROOT}/models"
MODEL="${MODEL_DIR}/Qwen_Qwen3-0.6B-Q4_K_M.gguf"
MODEL_URL="https://huggingface.co/bartowski/Qwen_Qwen3-0.6B-GGUF/resolve/main/Qwen_Qwen3-0.6B-Q4_K_M.gguf"
pkg update -y
pkg install -y git cmake clang make pkg-config curl proot-distro
mkdir -p "${MODEL_DIR}" "${HOME}/src"
if [ ! -d "${SRC}/.git" ]; then git clone --depth 1 https://github.com/ggml-org/llama.cpp.git "${SRC}"; else git -C "${SRC}" pull --ff-only; fi
cmake -S "${SRC}" -B "${SRC}/build" -DCMAKE_BUILD_TYPE=Release -DGGML_OPENMP=ON
cmake --build "${SRC}/build" --config Release -j2 --target llama-server
if [ ! -s "${MODEL}" ]; then curl -L --fail --retry 3 --output "${MODEL}.part" "${MODEL_URL}"; mv "${MODEL}.part" "${MODEL}"; fi
printf '\nLocal AI runtime installed.\nModel: %s\n' "${MODEL}"
