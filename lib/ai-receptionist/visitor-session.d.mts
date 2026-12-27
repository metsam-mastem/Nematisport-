export const VISITOR_COOKIE:string;
export const VISITOR_TTL_SECONDS:number;
export function issueVisitorToken(secret:string,now?:number):string;
export function verifyVisitorToken(token:string|null|undefined,secret:string,now?:number):string|null;
