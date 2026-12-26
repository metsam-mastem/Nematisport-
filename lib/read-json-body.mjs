/**
 * Read and parse a bounded JSON request body.
 * The stream is consumed incrementally so chunked requests cannot bypass the limit.
 * @param {Request} request
 * @param {number} maxBytes
 * @returns {Promise<unknown>}
 */
export async function readJsonBody(request, maxBytes = 32 * 1024) {
  const contentType = request.headers.get("content-type");
  if (!contentType) throw new Error("unsupported_media_type");
  const mediaType = contentType.split(";", 1)[0].trim().toLowerCase();
  if (mediaType !== "application/json" && !/^application\/[a-z0-9!#  const contentType = request.headers.get("content-type");
  if (contentType) {
    const mediaType = contentType.split(";", 1)[0].trim().toLowerCase();
    if (mediaType !== "application/json" && !/^application\/[a-z0-9!#$&^_.+-]+\+json$/.test(mediaType)) {
      throw new Error("unsupported_media_type");
    }
  }^_.+-]+\+json$/.test(mediaType)) {
    throw new Error("unsupported_media_type");
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > maxBytes) {
    throw new Error("request_too_large");
  }
  if (!request.body) throw new Error("invalid_json");

  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      total += part.value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error("request_too_large");
      }
      chunks.push(part.value);
    }
  } catch (error) {
    if (error instanceof Error && error.message === "request_too_large") throw error;
    throw new Error("invalid_json");
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new Error("invalid_json");
  }
}
