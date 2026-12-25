# AI & Agent Strategy — Findings and Product Decision

**Status:** Architecture decision; optional capability, not a production dependency.

## 1. What exists today

- The repository contains a Studio interface and a server route wired to a loopback llama.cpp endpoint and Qwen3 0.6B.
- The route returns `toolsUsed: 0`; it does not expose a tool registry or execute business actions.
- The feature is a constrained text assistant for drafting and summarization, not an autonomous agent.
- The current implementation depends on local runtime configuration and local persistence assumptions. It is not suitable as-is for an online multi-user deployment.
- Research about Google AI Studio Build Mode describes a development/prototyping tool that can generate code and experiment with model/function-calling patterns. It is not itself Nematisport's production agent runtime.
- Google Flow is a creative media generation/editing product. It can support campaign asset production, but it is not a commerce, inventory or production system.

## 2. Definitions

| Capability | Meaning | Nematisport position |
|---|---|---|
| Generative AI | Produces text, images or other content | Optional |
| Assistant | Responds to a user with bounded context | Candidate feature |
| Tool calling | Model requests an explicitly registered function | Not currently implemented in the Studio route |
| Agent | Selects and invokes permitted tools toward a task | Not currently implemented |
| Agentic workflow | Multi-step orchestration with state, permissions and oversight | Future research only |

## 3. Recommended product uses

- Draft product descriptions from approved product attributes.
- Summarize customer enquiries and prepare response drafts.
- Draft quotations, production briefs and print-job checklists from verified records.
- Help staff search approved catalogue and operational knowledge.
- Generate campaign concepts and creative briefs; generated media must carry provenance and approval status.
- Translate and proofread Persian/English content while preserving product facts.

## 4. Explicitly prohibited autonomous actions

AI must not independently:
- Publish or alter price, stock, product specifications or production capacity.
- Accept/reject quotes or orders.
- Reserve/release inventory or change payment state.
- Issue refunds, change customer permissions or delete records.
- Send external messages or publish marketing material without human approval.
- Treat generated media or text as proof of product quality, certification or availability.

## 5. Target architecture for AI

All model calls go through a server-side AI gateway:
1. Authenticate the user and check role/tenant scope.
2. Minimize and redact context; retrieve only records the user may access.
3. Apply provider/model policy, token and cost limits.
4. For tool use, enforce a server-owned allowlist and validate arguments.
5. Use read-only tools by default.
6. Require explicit human confirmation for any write action.
7. Validate outputs and label generated content as draft.
8. Record model/provider, version, prompt template version, tools requested/used, actor, approval and outcome.
9. Provide timeout, fallback and disable switch; core business workflows remain available without AI.

## 6. Provider and tooling decisions

- No production AI provider is selected in this document.
- Google AI Studio may be used for isolated prototyping and code generation; GitHub remains the canonical source and all generated code requires review and CI.
- Google Flow may be used by creative staff for campaign assets; outputs require product-fidelity, rights and human review.
- Do not introduce local model downloads, Termux, Gemini, Firebase or another vendor as a mandatory runtime dependency without a separate approved decision.
- Do not build an agent framework until a concrete user journey, authorized tool set, risk model and measurable benefit are approved.

## 7. Verdict

**Current state: a local-model drafting assistant, not an agent.**  
**Target state: optional hosted assistant behind a governed AI gateway.**  
**Agentic automation: deferred.** Begin with read-only retrieval and drafting; only consider narrow, human-confirmed tools after authentication, RBAC, audit and E2E controls are production-ready.
