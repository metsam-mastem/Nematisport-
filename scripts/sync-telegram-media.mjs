import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  detectImageFormat,
  fetchTelegramImageResponse,
  getAssetPath,
  readBoundedResponse,
  sha256,
  verifyExistingLocalAsset,
} from '../lib/telegram-media-sync.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = resolve(root, 'data/catalog/telegram-media-manifest.json');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
let mirrored = 0;
let preserved = 0;

for (const item of manifest.items) {
  const previousAssets = Array.isArray(item.localAssets) ? item.localAssets : [];
  const localAssets = [];
  for (let index = 0; index < item.images.length; index += 1) {
    const sourceUrl = item.images[index];
    let response;
    try {
      ({ response } = await fetchTelegramImageResponse(sourceUrl));
    } catch (error) {
      const previous = previousAssets.find((asset) => asset.sourceUrl === sourceUrl);
      const verified = await verifyExistingLocalAsset(
        previous,
        sourceUrl,
        (assetPath) => readFile(resolve(root, 'public', assetPath.slice(1))),
      );
      if (!verified) {
        throw new Error(
          `Unable to refresh product ${item.code} image ${index + 1}; no verified local fallback exists`,
          { cause: error },
        );
      }
      localAssets.push(verified);
      preserved += 1;
      console.warn(`Preserved verified local image for product ${item.code}, image ${index + 1}; source refresh unavailable.`);
      continue;
    }

    const bytes = await readBoundedResponse(response);
    const format = detectImageFormat(bytes, response.headers.get('content-type') || '');
    const relativePath = getAssetPath(item.code, index, format.extension);
    const absolutePath = resolve(root, relativePath);
    await mkdir(dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, bytes);
    localAssets.push({ path: `/${relativePath.slice('public/'.length)}`, sourceUrl, mimeType: format.mimeType, bytes: bytes.length, sha256: sha256(bytes) });
    mirrored += 1;
    console.log(`Mirrored product ${item.code} image ${index + 1}: ${bytes.length} bytes sha256=${sha256(bytes)}`);
  }
  item.localAssets = localAssets;
}

manifest.source.note = 'Original Telegram CDN URLs are retained as provenance; verified local copies are stored under public/media/products/telegram and referenced through localAssets. A previously mirrored asset is retained only when its source URL, byte length, image signature and SHA-256 still match the manifest.';
manifest.source.binaryMirrorUpdatedAt = new Date().toISOString();
manifest.source.binaryMirrorStatus = preserved > 0 ? 'partial' : 'verified';
manifest.source.binaryMirrorCount = mirrored + preserved;
manifest.source.binaryMirrorPreservedCount = preserved;
await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Completed: ${mirrored} refreshed and ${preserved} preserved verified Telegram product images.`);
