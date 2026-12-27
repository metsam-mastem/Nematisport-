export interface FabricMeshOptions {
  segments?: number;
  amplitude?: number;
}
export interface FabricMeshGeometry {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint16Array;
  vertexCount: number;
  triangleCount: number;
  segments: number;
}
export function generateFabricMesh(options?: FabricMeshOptions): FabricMeshGeometry;
