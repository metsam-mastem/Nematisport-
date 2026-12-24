/**
 * Gemini Developer API (Google AI Studio) stateless Interactions API steps.
 * Keep this schema aligned with https://ai.google.dev/gemini-api/docs/get-started.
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
    name,
    call_id: callId,
    result: [{ type: "text", text: JSON.stringify(result) }],
  };
}
