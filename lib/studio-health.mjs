/**
 * Public Studio status is intentionally limited to the two UI capabilities
 * required by the client. Never return provider, model, host, or secret state.
 */
export function createPublicStudioHealth(configured, accessRequired) {
  return {
    configured: Boolean(configured),
    accessRequired: Boolean(accessRequired),
  };
}
