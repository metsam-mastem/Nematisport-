export interface ManagerSession {
  sub:string;
  roleBindings:Array<{role:string;scopeId:string|null}>;
}
export interface ManagerMutationConfig {
  permission:string;
  getSession:()=>Promise<ManagerSession|null>;
  authorizeAccess:(session:ManagerSession,permission:string,context:{scopeId:string})=>boolean;
  getParams:(context:unknown)=>Promise<Record<string,string>>;
  validParams:(params:Record<string,string>)=>boolean;
  readBody:(request:Request)=>Promise<unknown>;
  validateBody:(body:unknown)=>string|null;
  execute:(input:{params:Record<string,string>;value:unknown;scopes:string[];session:ManagerSession})=>unknown|Promise<unknown>;
  mapError:(error:unknown)=>{status:number;error:string};
}
export function createManagerMutationHandler(config:ManagerMutationConfig):(request:Request,context:unknown)=>Promise<Response>;
export function isUuid(value:unknown):boolean;
