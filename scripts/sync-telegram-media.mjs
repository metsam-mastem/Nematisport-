import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  detectImageFormat,
  fetchTelegramImageResponse,
  getAssetPath,
  readBoundedResponse,
  sha256,
} from '../lib/telegram-media-sync.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = resolve(root, 'data/catalog/telegram-media-manifest.json');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
let mirrored = 0;

for (const item of manifest.items) {
  const localAssets = [];
  for (let index = 0; index < item.images.length; index += 1) {
    const sourceUrl = item.images[index];
    const { response } = await fetchTelegramImageResponse(sourceUrl);
    const bytes = await readBoundedResponse(response);
    const format = detectImageFormat(bytes, response.headers.get('content-type') || '');
    const relativePath = getAssetPath(item.code, index, format.extension);
    const absolutePath = resolve(root, relativePath);
    await mkdir(dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, bytes);
    localAssets.push({ path: \`/\${relativePath.replace(/^public\\//, '')}\`, sourceUrl, mimeType: format.mimeType, bytes: bytes.length, sha256: sha256(bytes) });
    mirrored += 1;
    console.log(\`Mirrored product \${item.code} image \${index + 1}: \${bytes.length} bytes sha256=\${sha256(bytes)}\`);
  }
  item.localAssets = localAssets;
}

manifest.source.note = 'Original Telegram CDN URLs are retained as provenance; verified local copies are stored under public/media/products/telegram and referenced through localAssets.';
manifest.source.binaryMirrorUpdatedAt = new Date().toISOString();
manifest.source.binaryMirrorStatus = 'verified';
manifest.source.binaryMirrorCount = mirrored;
await writeFile(manifestPath, \`\${JSON.stringify(manifest, null, 2)}\\n\`);
console.log(\`Completed: \${mirrored} verified Telegram product images mirrored.\`);
