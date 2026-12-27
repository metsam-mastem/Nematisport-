export interface AiChatMessage {role:"system"|"user"|"assistant";content:string}
export interface AiReply {text:string;model:string}
export function resolveAiProviderConfig(env?:NodeJS.ProcessEnv):{endpoint:string;apiKey:string;model:string}|null;
export function generateAiReply(options:{messages:AiChatMessage[];env?:NodeJS.ProcessEnv;fetchImpl?:typeof fetch}):Promise<AiReply>;
