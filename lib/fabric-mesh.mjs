/**
 * Procedural high-density fabric surface geometry.
 * Uses indexed triangles and Float32 attributes for WebGL2.
 */
export function generateFabricMesh({ segments = 144, amplitude = 0.16 } = {}) {
  if (!Number.isInteger(segments) || segments < 8 || segments > 240) {
    throw new RangeError("segments must be an integer between 8 and 240");
  }
  if (!Number.isFinite(amplitude) || amplitude < 0 || amplitude > 0.5) {
    throw new RangeError("amplitude must be a finite number between 0 and 0.5");
  }

  const width = segments + 1;
  const vertexCount = width * width;
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices = new Uint16Array(segments * segments * 6);

  for (let y = 0; y <= segments; y += 1) {
    const v = y / segments;
    for (let x = 0; x <= segments; x += 1) {
      const u = x / segments;
      const envelope = (x === 0 || x === segments || y === 0 || y === segments)
        ? 0
        : Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
      const folds =
        Math.sin(u * Math.PI * 6 + v * Math.PI * 1.4) * 0.68 +
        Math.sin(v * Math.PI * 5 - u * Math.PI * 2.2) * 0.32;
      const index = y * width + x;
      const offset = index * 3;
      positions[offset] = (u - 0.5) * 2.5;
      positions[offset + 1] = (v - 0.5) * 1.72;
      positions[offset + 2] = envelope === 0 ? 0 : amplitude * envelope * folds;
      uvs[index * 2] = u;
      uvs[index * 2 + 1] = v;
    }
  }

  const point = (x, y) => {
    const offset = (y * width + x) * 3;
    return [positions[offset], positions[offset + 1], positions[offset + 2]];
  };
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];

  for (let y = 0; y <= segments; y += 1) {
    for (let x = 0; x <= segments; x += 1) {
      const left = point(Math.max(0, x - 1), y);
      const right = point(Math.min(segments, x + 1), y);
      const top = point(x, Math.max(0, y - 1));
      const bottom = point(x, Math.min(segments, y + 1));
      const tangentX = right.map((value, i) => value - left[i]);
      const tangentY = bottom.map((value, i) => value - top[i]);
      const normal = cross(tangentX, tangentY);
      const length = Math.hypot(...normal) || 1;
      const offset = (y * width + x) * 3;
      normals[offset] = normal[0] / length;
      normals[offset + 1] = normal[1] / length;
      normals[offset + 2] = normal[2] / length;
    }
  }

  let cursor = 0;
  for (let y = 0; y < segments; y += 1) {
    for (let x = 0; x < segments; x += 1) {
      const a = y * width + x;
      const b = a + 1;
      const c = a + width;
      const d = c + 1;
      indices[cursor++] = a;
      indices[cursor++] = c;
      indices[cursor++] = b;
      indices[cursor++] = b;
      indices[cursor++] = c;
      indices[cursor++] = d;
    }
  }

  return {
    positions,
    normals,
    uvs,
    indices,
    vertexCount,
    triangleCount: segments * segments * 2,
    segments,
  };
}
