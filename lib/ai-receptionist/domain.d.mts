import type { KnowledgeHit } from "./store.mjs";
export const AGENT_ID:string;
export const AGENT_VERSION:string;
export const BUSINESS_DOMAINS:readonly string[];
export const DOMAIN_SYSTEM_INSTRUCTIONS:string;
export function classifyVisitorIntent(input:unknown):string;
export function buildAgentSystemPrompt(options?:{knowledge?:KnowledgeHit[];intent?:string}):string;
