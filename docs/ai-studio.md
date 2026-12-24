# Nematisport Local AI Studio

## Runtime
- Inference engine: llama.cpp
- API: OpenAI-compatible Chat Completions
- Endpoint: `http://127.0.0.1:8081/v1`
- Default model: Qwen3 0.6B Q4_K_M (GGUF, approximately 484 MB)
- Runtime binding: loopback only
- Inference network requirement: none after initial installation

## Setup
Run `bash scripts/termux/install-local-ai.sh` on Android Termux. Start the model with `npm run local:ai:start`.

## Security
- The model server must bind to 127.0.0.1 only.
- The application rejects non-loopback inference endpoints.
- Optional `STUDIO_ACCESS_CODE` protects the Studio API.
- No prompt is sent to Gemini, Firebase AI Logic or another hosted model.
- Chat history remains in browser memory and is not persisted by default.

## Capabilities
The Studio supports general, sales, product, production, marketing and operations roles, plus conversation, product copy, quotation draft, technical brief, social post and production checklist formats.

The model is compact and intended for short drafting, classification and simple assistance. Verify business-critical, technical, legal and financial outputs.
