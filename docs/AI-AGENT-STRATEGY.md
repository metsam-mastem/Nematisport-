# AI & Agent Strategy — Findings and Product Decision

**Status:** Architecture decision; optional capability, not a production dependency.

## 1. What the code actually contains

The repository has three distinct layers of AI-related work:

1. **User-facing Studio prototype:** a page and API route currently call a loopback llama.cpp endpoint with a small Qwen model. The route builds a prompt and sends a normal chat-completions request. It does not invoke tools.
2. **Tool prototypes:** `lib/studio-tools.mjs` contains three deterministic, read-only helper functions: catalogue lookup, service catalogue listing and order-workflow retrieval. Tests verify the allowlist and factual warnings.
3. **Agent protocol scaffolding:** `lib/studio-interactions.mjs` constructs Gemini Interactions API user-input and function-result step objects. Tests verify their shape and call-ID correlation.

These parts are not wired into one active agent loop. The live route does not dispatch `executeStudioTool`, does not consume model function-call requests, and returns `toolsUsed: 0`. The UI's "specialist agent" label is a role/persona label, not evidence of an autonomous agent.

**Finding:** There are useful isolated tool and protocol experiments, but no functioning production agent or agentic workflow.

## 2. External AI products researched

| Product/tool | Actual role | Nematisport decision |
|---|---|---|
| Google AI Studio Build Mode | Prototype/generate web and Android code; experiment with model calls and function calling | Development workbench only; GitHub remains canonical |
| Google Flow | Generate/edit campaign video and creative media | Optional creative-production tool, outside commerce runtime |
| Gemini / hosted model API | Potential hosted model provider | Not selected; requires separate privacy, cost, retention and security review |
| Current llama.cpp + Qwen local setup | Local inference prototype | Remove from product runtime; not an online production dependency |

## 3. Product value candidates

- Draft product descriptions from approved product attributes.
- Summarize customer enquiries and prepare response drafts.
- Draft quotations, production briefs and print-job checklists from verified records.
- Search approved catalogue and operational knowledge within the user's authorization scope.
- Generate campaign concepts and creative briefs; generated media requires provenance and human approval.
- Proofread and translate Persian/English content without altering product facts.

## 4. Agent levels and status

| Level | Capability | Status |
|---|---|---|
| L0 | Prompt-based text generation | Prototype exists |
| L1 | Deterministic read-only helper tools | Helper functions and unit tests exist |
| L2 | Model chooses and invokes tools in a controlled loop | Not implemented in active route |
| L3 | Multi-step agent with memory/state and policy checks | Not implemented |
| L4 | Agent performs business writes or external actions | Explicitly out of scope for now |

## 5. Target online AI architecture

If a concrete use case is approved, all model calls pass through a server-side AI gateway:
1. Authenticate user and enforce role, tenant and record-level access.
2. Minimize/redact context and retrieve only authorized records.
3. Apply provider/model allowlist, token/cost budgets and timeouts.
4. Register tools on the server; default to read-only.
5. Validate every tool argument and result against schemas.
6. Require explicit human confirmation for any write action.
7. Label generated content as draft; human approval is required before publishing or sending.
8. Audit actor, provider/model, prompt-template version, tool requests/results, approval and outcome.
9. Provide disable switch and provider-failure behavior; core business operations must work without AI.

## 6. Prohibited autonomous actions

AI must not independently publish or alter prices, stock, specifications, production capacity, quotes, orders, inventory reservations, payments, refunds, customer permissions or customer communications. It must not delete business records or treat generated media/text as proof of product quality, certification or availability.

## 7. Decision

- Remove local inference and Termux-specific AI setup from the product.
- Keep AI as an optional future server-side service, not a prerequisite.
- Preserve the read-only tool concepts as design references only until integrated behind authentication/RBAC and covered by API/E2E tests.
- Do not build an agent framework until a named workflow, allowed tools, human approval points, risk assessment and measurable benefit are approved.

**Bottom line:** Nematisport currently has an AI chat prototype plus disconnected read-only tool/protocol scaffolding. It does not yet have a functioning agent.