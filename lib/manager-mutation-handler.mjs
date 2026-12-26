const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value) {
  return typeof value === "string" && UUID.test(value);
}

/** Shared HTTP boundary for cookie-authenticated, scoped manager mutations. */
export function createManagerMutationHandler(config) {
  return async function handleManagerMutation(request, context) {
    const origin=request.headers.get("origin");
    try {
      if(!origin || new URL(origin).origin!==new URL(request.url).origin) {
        return Response.json({error:"invalid_origin"},{status:403});
      }
    } catch {
      return Response.json({error:"invalid_origin"},{status:403});
    }

    const session=await config.getSession();
    if(!session) return Response.json({error:"unauthorized"},{status:401});

    const scopes=session.roleBindings
      .filter(binding=>binding.role==="manager")
      .map(binding=>binding.scopeId)
      .filter(scope=>typeof scope==="string"&&scope.length>0);
    if(!scopes.some(scope=>config.authorizeAccess(session,config.permission,{scopeId:scope}))) {
      return Response.json({error:"forbidden"},{status:403});
    }

    const params=await config.getParams(context);
    if(!config.validParams(params)) return Response.json({error:"invalid_id"},{status:422});

    let body;
    try { body=await config.readBody(request); }
    catch { return Response.json({error:"invalid_json"},{status:400}); }
    const validationError=config.validateBody(body);
    if(validationError) return Response.json({error:validationError},{status:422});

    try {
      const result=await config.execute({params,value:body,scopes,session});
      return Response.json(result,{headers:{"Cache-Control":"no-store"}});
    } catch(error) {
      const mapped=config.mapError(error);
      return Response.json({error:mapped.error},{status:mapped.status});
    }
  };
}
