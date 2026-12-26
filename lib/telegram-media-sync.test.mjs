import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectImageFormat,
  fetchTelegramImageResponse,
  getAssetPath,
  getProductImagePaths,
  readBoundedResponse,
  validateTelegramImageUrl,
} from './telegram-media-sync.mjs';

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

test('accepts only HTTPS Telegram CDN media URLs without credentials or alternate ports', () => {
  assert.equal(validateTelegramImageUrl('https://cdn4.telesco.pe/file/example.jpg').hostname, 'cdn4.telesco.pe');
  assert.throws(() => validateTelegramImageUrl('https://example.com/image.jpg'), /Untrusted Telegram media host/);
  assert.throws(() => validateTelegramImageUrl('http://cdn4.telesco.pe/file/example.jpg'), /HTTPS is required/);
  assert.throws(() => validateTelegramImageUrl('https://user@cdn4.telesco.pe/file/example.jpg'), /Untrusted Telegram media host/);
  assert.throws(() => validateTelegramImageUrl('https://cdn4.telesco.pe:8443/file/example.jpg'), /Untrusted Telegram media host/);
});

test('rejects an off-host redirect before making a request to its destination', async () => {
  let calls = 0;
  const fakeFetch = async () => {
    calls += 1;
    return new Response(null, { status: 302, headers: { location: 'http://127.0.0.1:8080/private' } });
  };
  await assert.rejects(
    fetchTelegramImageResponse('https://cdn4.telesco.pe/file/source.jpg', { fetchImpl: fakeFetch }),
    /Untrusted Telegram media redirect target/,
  );
  assert.equal(calls, 1);
});

test('follows only validated HTTPS Telegram CDN redirects', async () => {
  const requested = [];
  const fakeFetch = async (url, options) => {
    requested.push({ url: String(url), redirect: options.redirect });
    if (requested.length === 1) {
      return new Response(null, { status: 302, headers: { location: '/file/second.jpg' } });
    }
    return new Response(Buffer.from([0xff, 0xd8, 0xff]), { status: 200 });
  };
  const result = await fetchTelegramImageResponse('https://cdn4.telesco.pe/file/first.jpg', { fetchImpl: fakeFetch });
  assert.equal(requested.length, 2);
  assert.deepEqual(requested.map((entry) => entry.redirect), ['manual', 'manual']);
  assert.equal(result.url.pathname, '/file/second.jpg');
});

test('enforces the byte ceiling while streaming even without Content-Length', async () => {
  const response = new Response(Buffer.from('0123456789'));
  await assert.rejects(readBoundedResponse(response, 4), /image_too_large/);
});

test('rejects an oversized declared Content-Length before reading the body', async () => {
  const response = new Response(Buffer.from('ok'), { headers: { 'content-length': '99' } });
  await assert.rejects(readBoundedResponse(response, 4), /image_too_large/);
});

test('reads bounded response bytes and rejects empty responses', async () => {
  assert.deepEqual(await readBoundedResponse(new Response(Buffer.from('image')), 8), Buffer.from('image'));
  await assert.rejects(readBoundedResponse(new Response(null)), /empty_image_response/);
});

test('prefers verified local product assets and falls back to Telegram CDN URLs', () => {
  assert.deepEqual(getProductImagePaths({ images: ['https://cdn4.telesco.pe/file/remote.jpg'], localAssets: [{ path: '/media/products/telegram/37-01.jpg' }] }), ['/media/products/telegram/37-01.jpg']);
  assert.deepEqual(getProductImagePaths({ images: ['https://cdn4.telesco.pe/file/remote.jpg'], localAssets: [] }), ['https://cdn4.telesco.pe/file/remote.jpg']);
});
