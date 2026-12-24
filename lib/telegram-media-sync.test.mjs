import test from 'node:test';
import assert from 'node:assert/strict';
import { detectImageFormat, getAssetPath, validateTelegramImageUrl } from './telegram-media-sync.mjs';

test('detects supported JPEG, PNG and WebP files from their binary signatures', () => {
  assert.equal(detectImageFormat(Buffer.from([0xff, 0xd8, 0xff, 0xdb]), 'image/jpeg').extension, 'jpg');
  assert.equal(detectImageFormat(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), 'image/png').extension, 'png');
  assert.equal(detectImageFormat(Buffer.from('RIFF0000WEBP'), 'image/webp').extension, 'webp');
});

test('rejects HTML responses and unsupported image formats', () => {
  assert.throws(() => detectImageFormat(Buffer.from('<html>blocked</html>'), 'text/html'), /Unsupported image payload/);
  assert.throws(() => detectImageFormat(Buffer.from('GIF89a'), 'image/gif'), /Unsupported image payload/);
});

test('generates stable and traversal-safe asset paths', () => {
  assert.equal(getAssetPath('37', 0, 'jpg'), 'public/media/products/telegram/37-01.jpg');
  assert.throws(() => getAssetPath('../x', 0, 'jpg'), /Invalid product code/);
  assert.throws(() => getAssetPath('37', -1, 'jpg'), /Invalid image index/);
});

test('accepts only HTTPS Telegram CDN media URLs', () => {
  assert.equal(validateTelegramImageUrl('https://cdn4.telesco.pe/file/example.jpg').hostname, 'cdn4.telesco.pe');
  assert.throws(() => validateTelegramImageUrl('https://example.com/image.jpg'), /Untrusted Telegram media host/);
  assert.throws(() => validateTelegramImageUrl('http://cdn4.telesco.pe/file/example.jpg'), /HTTPS is required/);
});

test('prefers verified local product assets and falls back to Telegram CDN URLs', async () => {
  const { getProductImagePaths } = await import('./telegram-media-sync.mjs');
  assert.deepEqual(getProductImagePaths({ images: ['https://cdn4.telesco.pe/file/remote.jpg'], localAssets: [{ path: '/media/products/telegram/37-01.jpg' }] }), ['/media/products/telegram/37-01.jpg']);
  assert.deepEqual(getProductImagePaths({ images: ['https://cdn4.telesco.pe/file/remote.jpg'], localAssets: [] }), ['https://cdn4.telesco.pe/file/remote.jpg']);
});
