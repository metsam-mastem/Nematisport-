import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectImageFormat,
  fetchTelegramImageResponse,
  getAssetPath,
  getProductImagePaths,
  readBoundedResponse,
  validateTelegramImageUrl,
  verifyExistingLocalAsset,
  sha256,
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


test('preserves a previous local image only when source, bytes, signature and SHA-256 match', async () => {
  const bytes = Buffer.from([0xff, 0xd8, 0xff, 0xdb, 0x00]);
  const sourceUrl = 'https://cdn4.telesco.pe/file/source.jpg';
  const asset = {
    path: '/media/products/telegram/37-01.jpg',
    sourceUrl,
    mimeType: 'image/jpeg',
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
  const readBytes = async (path) => {
    assert.equal(path, asset.path);
    return bytes;
  };
  assert.deepEqual(await verifyExistingLocalAsset(asset, sourceUrl, readBytes), asset);
  assert.equal(await verifyExistingLocalAsset(asset, 'https://cdn4.telesco.pe/file/other.jpg', readBytes), null);
  assert.equal(await verifyExistingLocalAsset({ ...asset, sha256: '0'.repeat(64) }, sourceUrl, readBytes), null);
  assert.equal(await verifyExistingLocalAsset({ ...asset, path: '/media/products/telegram/../../secret.jpg' }, sourceUrl, readBytes), null);
  assert.equal(await verifyExistingLocalAsset({ ...asset, mimeType: 'image/png' }, sourceUrl, readBytes), null);
});

test('does not preserve an asset when the local file is unavailable', async () => {
  const asset = {
    path: '/media/products/telegram/37-01.jpg',
    sourceUrl: 'https://cdn4.telesco.pe/file/source.jpg',
    mimeType: 'image/jpeg',
    bytes: 5,
    sha256: '0'.repeat(64),
  };
  assert.equal(await verifyExistingLocalAsset(asset, asset.sourceUrl, async () => { throw new Error('ENOENT'); }), null);
});
