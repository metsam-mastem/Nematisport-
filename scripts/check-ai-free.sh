#!/usr/bin/env bash
# Enforce the repository's AI-free active runtime boundary.
# Historical audit and migration records under docs/ are intentionally excluded.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"

targets=(
  app
  components
  lib
  scripts/termux
  public
  .github/workflows/release-delivery.yml
  package.json
  .env.example
)

patterns='(/studio|StudioClient|STUDIO_ACCESS_CODE|LOCAL_LLM|llama\.cpp|Qwen3?|install-local-ai|start-local-ai|/v1/chat/completions|OPENAI_API_KEY|GEMINI_API_KEY|ANTHROPIC_API_KEY|@openai/|openai|@google/generative-ai|@anthropic-ai|langchain|ollama)'

existing=()
for target in "${targets[@]}"; do
  [[ -e "$target" ]] && existing+=("$target")
done

if (("${#existing[@]}" == 0)); then
  echo "AI-free check: no target paths found" >&2
  exit 2
fi

if grep -RInE \
  --exclude='check-ai-free.sh' \
  --exclude-dir='.git' \
  --exclude-dir='node_modules' \
  "$patterns" "${existing[@]}"; then
  echo "AI-free check: forbidden active-runtime reference found" >&2
  exit 1
fi

echo "AI-free check: PASS (active runtime paths contain no prohibited AI integration markers)"
