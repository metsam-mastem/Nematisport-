/**
 * Gemini Developer API stateless Interactions API steps.
 * The API expects Step objects in input and structured JSON in function_result.result.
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
