import test from "node:test";
import assert from "node:assert/strict";
import { generateFabricMesh } from "./fabric-mesh.mjs";

test("generates a high-density indexed fabric mesh with predictable topology", () => {
  const mesh = generateFabricMesh({ segments: 128 });
  assert.equal(mesh.vertexCount, 129 * 129);
  assert.equal(mesh.triangleCount, 128 * 128 * 2);
  assert.equal(mesh.positions.length, mesh.vertexCount * 3);
  assert.equal(mesh.normals.length, mesh.vertexCount * 3);
  assert.equal(mesh.uvs.length, mesh.vertexCount * 2);
  assert.equal(mesh.indices.length, mesh.triangleCount * 3);
  assert.ok(mesh.indices instanceof Uint16Array);
});

test("keeps all generated vertex attributes finite and normals normalized", () => {
  const mesh = generateFabricMesh({ segments: 32, amplitude: 0.12 });
  for (const value of [...mesh.positions, ...mesh.normals, ...mesh.uvs]) {
    assert.ok(Number.isFinite(value));
  }
  for (let i = 0; i < mesh.normals.length; i += 3) {
    const length = Math.hypot(mesh.normals[i], mesh.normals[i + 1], mesh.normals[i + 2]);
    assert.ok(Math.abs(length - 1) < 1e-4);
  }
});

test("fabric edges remain anchored to the reference plane", () => {
  const mesh = generateFabricMesh({ segments: 24 });
  for (let y = 0; y <= 24; y += 1) {
    for (const x of [0, 24]) {
      const index = (y * 25 + x) * 3 + 2;
      assert.equal(mesh.positions[index], 0);
    }
  }
});

test("rejects segment counts outside the safe 16-bit index range", () => {
  assert.throws(() => generateFabricMesh({ segments: 7 }), /segments/);
  assert.throws(() => generateFabricMesh({ segments: 241 }), /segments/);
});
