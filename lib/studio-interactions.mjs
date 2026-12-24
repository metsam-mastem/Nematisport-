/**
 * Build stateless Interactions API steps using the documented Step schema.
 * @param {string} text
 */
export function createStudioUserInput(text) {
  return {
    type: "user_input",
    content: [{ type: "text", text }],
  };
}

/**
 * @param {{callId: string, name: string, result: unknown}} input
 */
export function createStudioFunctionResult({ callId, name, result }) {
  if (!callId || !name) throw new Error("function_result_requires_call_id_and_name");
  return {
    type: "function_result",
    call_id: callId,
    name,
    result,
  };
}
