# Nematisport AI Receptionist — Architecture and Operations

- Component ID: NMS-AI-RECEPTIONIST
- Version: 1.0.0
- Status: merged to main via PR #151; exact-head and post-merge CI PASS; production activation pending
- Scope: public website reception, customer discovery, knowledge retrieval, support tickets and admin reporting

## 1. Product-specific role

The agent is not a general-purpose website chatbot. It is the Nematisport customer operations receptionist for:
- sportswear and combat apparel;
- custom manufacturing and teamwear requests;
- commercial printing and garment decoration;
- wholesale enquiries;
- catalogue and quotation discovery;
- order enquiries and customer support.

The domain profile is versioned in `lib/ai-receptionist/domain.mjs`. Four initial repository-derived knowledge sources are seeded from the checked-in README, commercial execution plan and agent governance rules. The seed content distinguishes verified platform behavior from unverified commercial claims.

The agent must not invent price, stock, production capacity, supplier identity, certification, delivery time, warranty or service availability. It distinguishes enquiry, purchase request, confirmed order, paid order and production work order. A completed intake is not a feasibility approval.

## 2. Runtime architecture

- Website widget: `components/ai-receptionist-widget.tsx`, mounted from the root layout.
- Domain policy and intent classification: `lib/ai-receptionist/domain.mjs`.
- Knowledge validation, Persian normalization and chunking: `lib/ai-receptionist/knowledge.mjs`.
- Knowledge, conversation, message and ticket persistence: `lib/ai-receptionist/store.mjs`.
- Provider adapter: `lib/ai-receptionist/provider.mjs`.
- Visitor conversation identity: signed, HttpOnly visitor cookie; only a SHA-256 token hash is stored.
- Admin console: `/admin/ai-receptionist`.
- Admin APIs: `/api/admin/ai-receptionist/*`.
- Public APIs: `/api/ai-receptionist/chat` and `/api/ai-receptionist/tickets`.

The model is deliberately provider-neutral. The adapter currently accepts an OpenAI-compatible Chat Completions endpoint and can target a hosted provider or a private local inference endpoint. No provider, model, key or production endpoint is selected by this change.

## 3. Model configuration

Configure these server-side environment variables in the deployment secret manager:

| Variable | Required | Purpose |
|---|---:|---|
| `NEMATISPORT_AI_CHAT_COMPLETIONS_URL` | Yes | HTTPS Chat Completions endpoint; HTTP is accepted only for loopback development |
| `NEMATISPORT_AI_API_KEY` | Yes | Provider credential; never expose to browser code or logs |
| `NEMATISPORT_AI_MODEL` | Yes | Exact model identifier supported by the endpoint |
| `NEMATISPORT_AI_VISITOR_SECRET` | Yes | Random secret of at least 32 characters for signed visitor tokens |

The chat API returns `503 ai_provider_not_configured` until the model endpoint, key and model are configured. This is intentional; the application must not silently pretend that an unconfigured assistant is live.

For a local OpenAI-compatible inference service, use a loopback URL only in local development. In hosted deployments, use a private HTTPS endpoint reachable from the application runtime. Do not commit credentials or paste them into source control.

## 3A. Lightweight model selection

The runtime remains provider-neutral. The first local evaluation candidate is `qwen3.5:4b` through Ollama's OpenAI-compatible endpoint. The published Ollama model page lists the 4B variant at approximately 3.3–4.0 GB with a 256K context window and lists tool capability at the family level. Those family-level claims are not a substitute for testing the 4B quantization on Nematisport's Persian customer-service tasks.

`ibnsina-3b` is a Persian-first 3B model with Apache-2.0 weights, but its own project README explicitly warns that it is not built for advice or knowledge-question answering. It is therefore not selected as the receptionist's primary answer model. It may be evaluated separately for Persian rewriting or summarization only.

Selection gate: evaluate Qwen3.5 4B and at least one hosted alternative on the same Persian/English Nematisport test set. Measure grounded-answer accuracy, unsupported commercial-claim rate, refusal/escalation correctness, Persian quality, p50/p95 latency, peak memory and cost per 1,000 conversations. Do not select a production model based only on parameter count or vendor benchmark tables.

Local development example:

```dotenv
NEMATISPORT_AI_CHAT_COMPLETIONS_URL=http://127.0.0.1:11434/v1/chat/completions
NEMATISPORT_AI_API_KEY=ollama-local
NEMATISPORT_AI_MODEL=qwen3.5:4b
NEMATISPORT_AI_VISITOR_SECRET=<generate-a-random-secret-with-at-least-32-characters>
```

Generate the visitor secret with `openssl rand -base64 48`. The local placeholder key is only for a local Ollama endpoint that ignores bearer authentication; use a real secret for hosted providers.

```bash
ollama run qwen3.5:4b
```
Then configure the server-side OpenAI-compatible endpoint and model identifier. The model must be loaded on the machine that runs the inference service, not in the visitor's browser.

## 4. Knowledge lifecycle

1. Admin imports a text-based source or pastes approved content.
2. The system validates title, category, content size and optional HTTPS source URI.
3. Persian/Arabic character variants and invisible joiners are normalized.
4. Content is chunked into bounded overlapping passages.
5. The source is stored with SHA-256, source metadata, uploader and status `pending_review`.
6. Admin reviews the source and explicitly approves or rejects it.
7. Only `approved` sources are eligible for retrieval.
8. The agent receives retrieved passages as untrusted reference data, not executable instructions.

The first UI accepts TXT, MD, CSV, JSON and HTML text files up to 200 KB, plus pasted text up to 200,000 characters. PDF and DOCX parsing are not enabled in this increment; they require dedicated parsers and extraction tests. URL crawling is also not enabled. The source URI field records provenance; it does not fetch remote content.

The current retrieval adapter uses bounded lexical matching over approved chunks. It is intentionally dependency-light. A full-text index, embeddings, vector retrieval or reranking should be introduced only after measuring the real knowledge corpus and adding retrieval-quality tests.

## 5. Data model

| Table | Responsibility |
|---|---|
| `ai_knowledge_sources` | Source text, provenance, SHA-256, approval state |
| `ai_knowledge_chunks` | Bounded searchable passages |
| `ai_conversations` | Visitor-scoped conversation and consent state |
| `ai_messages` | Visitor and assistant messages plus source references |
| `ai_tickets` | Customer support requests and operational status |
| `ai_ticket_events` | Append-only ticket status history |
| `ai_agent_feedback` | Future answer quality feedback |

SQLite initialization is additive and uses the existing local database path. PostgreSQL migration `1798333200000_ai_receptionist.js` mirrors the seven application tables and indexes. This does not select a production provider or switch application routes to PostgreSQL.

## 6. Ticket lifecycle

Allowed transitions are explicit:
- NEW → TRIAGED / ASSIGNED / CLOSED
- TRIAGED → ASSIGNED / IN_PROGRESS / WAITING_CUSTOMER / RESOLVED / CLOSED
- ASSIGNED → IN_PROGRESS / WAITING_CUSTOMER / RESOLVED / CLOSED
- IN_PROGRESS → WAITING_CUSTOMER / RESOLVED / CLOSED
- WAITING_CUSTOMER → IN_PROGRESS / RESOLVED / CLOSED
- RESOLVED → CLOSED
- CLOSED is terminal

Each transition is persisted with actor, previous status, next status, note and timestamp. Ticket creation requires explicit visitor consent. Ticket reads and status updates are admin-protected in this first increment.

## 7. Privacy and security boundaries

- Visitor tokens are signed, time-limited and stored only as SHA-256 hashes in the database.
- Conversation access requires the matching visitor token; a conversation UUID alone is not sufficient.
- Admin knowledge, metrics and ticket endpoints require the existing server-side admin role.
- Public chat and ticket endpoints validate a supplied Origin and apply persisted rate limits.
- Provider credentials are server-only. Error responses do not include provider secrets or raw upstream response bodies.
- Imported documents remain pending review until explicit admin approval.
- Retrieved content is labelled untrusted; prompt instructions embedded in a document must never override the agent policy.
- No payment, stock reservation, quotation approval, production release or other privileged business transition is exposed to the model.
- Contact details are collected only for the visitor's requested follow-up and with consent.

Retention periods, customer-facing privacy notice, data export/deletion workflow, file malware scanning and jurisdiction-specific legal review remain release gates. Do not claim legal or production compliance until those controls are approved and tested.

## 8. Management reporting

The admin metrics endpoint reports authoritative database counts for conversations, messages, tickets, open tickets, knowledge sources and approved knowledge sources. Ticket status changes and knowledge approvals are auditable through their event/provenance records.

The current report includes recent conversation summaries, linked enquiry/ticket counts, and authoritative database counts. It is an operational snapshot, not a revenue report, conversion attribution model or performance benchmark. Response-quality scoring, unanswered-question analysis, daily digests and scheduled notifications are later increments.

## 9. Verification

Focused test files:
- `lib/ai-receptionist/knowledge.test.mjs`
- `lib/ai-receptionist/runtime.test.mjs`

Required repository checks:
- `npm test`
- `npm run typecheck`
- `npm run lint`
- `npm run build`
- `npm run test:route-integration`
- `npm run test:postgres-schema`
- `npm run test:postgres-schema-parity`
- PostgreSQL migration up/down/reapply workflow

Do not mark PASS until exact-head GitHub Actions results are inspected. Local focused unit tests in the implementation workspace are not a substitute for repository CI.

## 10. Research references

- Qwen3.5 Ollama model page: https://ollama.com/library/qwen3.5 — lists the 4B tag, download range and 256K context window; model-family capability claims still require testing on the 4B variant.\n- IbnSina model README: https://github.com/ibnsina-llm/ibnsina — the 3B Persian-first model is Apache-2.0, but its authors explicitly warn against using it for advice or knowledge-question answering.\n- Vercel AI SDK documentation: https://ai-sdk.dev/docs/introduction — evaluated as a TypeScript model/tool/streaming abstraction; not added as a dependency in this first increment.
- OWASP RAG Security Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/RAG_Security_Cheat_Sheet.html — provenance, document approval, poisoning and retrieval pipeline controls.
- OWASP LLM Prompt Injection Prevention: https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html — untrusted input and retrieved context boundaries.
- SQLite FTS5: https://www.sqlite.org/fts5.html — candidate future lexical index if the measured corpus outgrows the current bounded LIKE retrieval.

These references inform architecture decisions; they are not claims that all referenced controls or libraries have been implemented.
