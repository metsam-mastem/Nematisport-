import { createHash } from 'node:crypto';

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

export function validateTelegramImageUrl(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:') throw new Error('HTTPS is required for Telegram media URLs');
  if (url.hostname !== 'cdn4.telesco.pe' || !url.pathname.startsWith('/file/')) {
    throw new Error('Untrusted Telegram media host or path');
  }
  return url;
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
