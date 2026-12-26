import { createHash } from 'node:crypto';

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

export function validateTelegramImageUrl(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:') throw new Error('HTTPS is required for Telegram media URLs');
  if (
    url.hostname !== 'cdn4.telesco.pe' ||
    !url.pathname.startsWith('/file/') ||
    url.username ||
    url.password ||
    (url.port && url.port !== '443')
  ) {
    throw new Error('Untrusted Telegram media host or path');
  }
  return url;
}

/**
 * Fetch a Telegram image without following an unvalidated redirect.
 * @param {string | URL} value
 * @param {{ fetchImpl?: typeof fetch, maxRedirects?: number, timeoutMs?: number }} options
 */
export async function fetchTelegramImageResponse(value, {
  fetchImpl = fetch,
  maxRedirects = 3,
  timeoutMs = 30_000,
} = {}) {
  let currentUrl = validateTelegramImageUrl(String(value));

  for (let redirects = 0; ; redirects += 1) {
    const response = await fetchImpl(currentUrl, {
      signal: AbortSignal.timeout(timeoutMs),
      redirect: 'manual',
      headers: { 'user-agent': 'NematisportMediaSync/1.0 (+public Telegram channel asset mirror)' },
    });

    if (REDIRECT_STATUSES.has(response.status)) {
      const location = response.headers.get('location');
      if (!location) throw new Error('Telegram media redirect is missing a Location header');
      if (redirects >= maxRedirects) throw new Error('Too many Telegram media redirects');

      let nextUrl;
      try {
        nextUrl = validateTelegramImageUrl(new URL(location, currentUrl).toString());
      } catch {
        try { await response.body?.cancel(); } catch {}
        throw new Error('Untrusted Telegram media redirect target');
      }
      try { await response.body?.cancel(); } catch {}
      currentUrl = nextUrl;
      continue;
    }

    if (!response.ok) throw new Error(`Telegram CDN returned HTTP ${response.status}`);
    if (response.url) validateTelegramImageUrl(response.url);
    return { response, url: currentUrl };
  }
}

/**
 * Read a response stream with a hard byte ceiling, even when Content-Length is absent or false.
 * @param {Response} response
 * @param {number} maxBytes
 * @returns {Promise<Buffer>}
 */
export async function readBoundedResponse(response, maxBytes = MAX_IMAGE_BYTES) {
  const declaredLength = response.headers.get('content-length');
  if (/^\\d+$/.test(declaredLength || '') && Number(declaredLength) > maxBytes) {
    try { await response.body?.cancel(); } catch {}
    throw new Error('image_too_large');
  }
  if (!response.body) throw new Error('empty_image_response');

  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      total += part.value.byteLength;
      if (total > maxBytes) {
        try { await reader.cancel(); } catch {}
        throw new Error('image_too_large');
      }
      chunks.push(Buffer.from(part.value));
    }
  } finally {
    reader.releaseLock();
  }

  if (total === 0) throw new Error('empty_image_response');
  return Buffer.concat(chunks, total);
}

export function detectImageFormat(buffer, contentType = '') {
  const bytes = Buffer.from(buffer);
  const mime = String(contentType).split(';')[0].trim().toLowerCase();
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { extension: 'jpg', mimeType: 'image/jpeg' };
  }
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { extension: 'png', mimeType: 'image/png' };
  }
  if (bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') {
    return { extension: 'webp', mimeType: 'image/webp' };
  }
  throw new Error(`Unsupported image payload (content-type: ${mime || 'unknown'})`);
}

/**
 * Verify a previously mirrored local asset before using it as a fallback.
 * The caller supplies the file reader so this function remains easy to test.
 */
export async function verifyExistingLocalAsset(asset, sourceUrl, readBytes) {
  if (!asset || typeof readBytes !== 'function' || asset.sourceUrl !== sourceUrl) return null;
  if (typeof asset.path !== 'string' || !/^\\/media\\/products\\/telegram\\/[A-Za-z0-9_-]+\\.(?:jpg|png|webp)$/.test(asset.path)) return null;
  if (!Number.isSafeInteger(asset.bytes) || asset.bytes <= 0 || !/^[a-f0-9]{64}$/.test(asset.sha256 || '')) return null;
  try {
    const bytes = Buffer.from(await readBytes(asset.path));
    if (bytes.length !== asset.bytes || sha256(bytes) !== asset.sha256) return null;
    const format = detectImageFormat(bytes, asset.mimeType || '');
    if (format.mimeType !== asset.mimeType) return null;
    return asset;
  } catch {
    return null;
  }
}

export function getAssetPath(productCode, index, extension) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,31}$/.test(String(productCode))) throw new Error('Invalid product code');
  if (!Number.isInteger(index) || index < 0 || index > 98) throw new Error('Invalid image index');
  if (!['jpg', 'png', 'webp'].includes(extension)) throw new Error('Invalid image extension');
  return `public/media/products/telegram/${productCode}-${String(index + 1).padStart(2, '0')}.${extension}`;
}

export function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

export const MAX_ASSET_BYTES = MAX_IMAGE_BYTES;

/** @param {{ images: string[], localAssets?: { path: string }[] }} item */
export function getProductImagePaths(item) {
  return item.localAssets?.length ? item.localAssets.map((asset) => asset.path) : item.images;
}
