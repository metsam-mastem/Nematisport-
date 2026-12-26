const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Build a testable HTTP boundary for a manager mutation route.
 * All authority (actor and scopes) is resolved from the server session.
 */
export function createManagerMutationHandler(config, dependencies) {
  return async function managerMutation(request, context) {
    const json = (body, status) => Response.json(body, {
      status,
      headers: { "Cache-Control": "no-store" },
    });

    const origin = request.headers.get("origin");
    try {
      if (!origin || new URL(origin).origin !== new URL(request.url).origin) {
        return json({ error: "invalid_origin" }, 403);
      }
    } catch {
      return json({ error: "invalid_origin" }, 403);
    }

    const session = await dependencies.getSession();
    if (!session) return json({ error: "unauthorized" }, 401);

    const bindings = Array.isArray(session.roleBindings) ? session.roleBindings : [];
    const scopes = bindings
      .filter((binding) => binding?.role === "manager")
      .map((binding) => binding.scopeId)
      .filter((scope) => typeof scope === "string" && scope.length > 0);

    if (!scopes.some((scope) => dependencies.authorizeAccess(
      session,
      config.permission,
      { scopeId: scope },
    ))) {
      return json({ error: "forbidden" }, 403);
    }

    const params = await context.params;
    const ids = {};
    for (const key of config.idParams) {
      const value = params?.[key];
      if (typeof value !== "string" || !UUID.test(value)) {
        return json({ error: "invalid_id" }, 422);
      }
      ids[key] = value;
    }

    let body;
    try {
      body = await dependencies.readJsonBody(request);
    } catch {
      return json({ error: "invalid_json" }, 400);
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return json({ error: config.invalidBodyError }, 422);
    }
    if (typeof body.status !== "string" || !config.statuses.includes(body.status)) {
      return json({ error: config.invalidStatusError }, 422);
    }
    if (body.note !== undefined && body.note !== null &&
        (typeof body.note !== "string" || body.note.length > 1000)) {
      return json({ error: "invalid_manager_note" }, 422);
    }

    try {
      const result = dependencies.mutate({
        ...ids,
        status: body.status,
        note: body.note ?? null,
        scopes,
        actorId: session.sub,
      });
      return json(result, 200);
    } catch (error) {
      const code = error instanceof Error ? error.message : config.fallbackError;
      const status = config.errorStatuses[code] ?? 503;
      return json({ error: status === 503 ? config.fallbackError : code }, status);
    }
  };
}
