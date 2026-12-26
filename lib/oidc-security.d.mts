export function safeReturnPath(value:string|null|undefined):string;
export function validateOidcRedirectUri(value:string|undefined,options?:{production?:boolean}):string;
export function validateOidcIssuer(value:string|undefined,options?:{production?:boolean}):URL;
