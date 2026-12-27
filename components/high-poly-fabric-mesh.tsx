"use client";

import { useEffect, useRef } from "react";
import { generateFabricMesh } from "@/lib/fabric-mesh.mjs";

const vertexSource = `#version 300 es
in vec3 position;
in vec3 normal;
in vec2 uv;
uniform float time;
uniform float aspect;
out vec3 vNormal;
out vec2 vUv;
out float vDepth;
void main() {
  float angle = 0.16 + sin(time * 0.18) * 0.055;
  float c = cos(angle);
  float s = sin(angle);
  vec3 p = position;
  p.xz = mat2(c, -s, s, c) * p.xz;
  p.y += sin(p.x * 2.2 + time * 0.12) * 0.025;
  vec3 n = normal;
  n.xz = mat2(c, -s, s, c) * n.xz;
  vNormal = normalize(n);
  vUv = uv;
  vDepth = p.z;
  gl_Position = vec4(p.x * 0.72 / max(aspect, 0.7), p.y * 0.92, p.z * 0.32, 1.0);
}`;

const fragmentSource = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec2 vUv;
in float vDepth;
uniform float time;
out vec4 outColor;
void main() {
  vec3 normal = normalize(vNormal);
  vec3 light = normalize(vec3(-0.45, 0.72, 0.9));
  float diffuse = max(dot(normal, light), 0.0);
  float rim = pow(1.0 - abs(normal.z), 2.0);
  float weave = sin(vUv.x * 210.0) * sin(vUv.y * 170.0);
  float thread = smoothstep(0.72, 0.98, abs(weave));
  vec3 ink = vec3(0.035, 0.075, 0.12);
  vec3 lapis = vec3(0.105, 0.24, 0.43);
  vec3 turquoise = vec3(0.035, 0.49, 0.46);
  vec3 saffron = vec3(0.95, 0.67, 0.25);
  float gradient = smoothstep(0.0, 1.0, vUv.x * 0.62 + vUv.y * 0.38);
  vec3 base = mix(ink, lapis, gradient);
  base = mix(base, turquoise, 0.2 + rim * 0.24 + max(vDepth, 0.0) * 0.18);
  base += saffron * thread * 0.075;
  vec3 color = base * (0.54 + diffuse * 0.58);
  color += saffron * pow(max(dot(reflect(-light, normal), vec3(0.0, 0.0, 1.0)), 0.0), 18.0) * 0.22;
  float edge = smoothstep(0.0, 0.065, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
  float alpha = edge * 0.92;
  outColor = vec4(color, alpha);
}`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export default function HighPolyFabricMesh() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = "connection" in navigator &&
      Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

    if (saveData || !("IntersectionObserver" in window) || !("ResizeObserver" in window)) {
      canvas.dataset.fallback = "true";
      return;
    }

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      powerPreference: "low-power",
      depth: false,
    });
    if (!gl) {
      canvas.dataset.fallback = "true";
      return;
    }

    const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
    const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
    if (!vertex || !fragment) {
      canvas.dataset.fallback = "true";
      return;
    }

    const program = gl.createProgram();
    const vao = gl.createVertexArray();
    if (!program || !vao) {
      canvas.dataset.fallback = "true";
      return;
    }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      canvas.dataset.fallback = "true";
      return;
    }

    const geometry = generateFabricMesh({ segments: 144, amplitude: 0.19 });
    gl.bindVertexArray(vao);
    gl.useProgram(program);

    const bindAttribute = (name: string, data: Float32Array, size: number) => {
      const location = gl.getAttribLocation(program, name);
      if (location < 0) return null;
      const buffer = gl.createBuffer();
      if (!buffer) return null;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
      return buffer;
    };

    const positionBuffer = bindAttribute("position", geometry.positions, 3);
    const normalBuffer = bindAttribute("normal", geometry.normals, 3);
    const uvBuffer = bindAttribute("uv", geometry.uvs, 2);
    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geometry.indices, gl.STATIC_DRAW);

    const timeLocation = gl.getUniformLocation(program, "time");
    const aspectLocation = gl.getUniformLocation(program, "aspect");
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    let frame = 0;
    let active = false;
    const start = performance.now();

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.25);
      const width = Math.max(1, Math.floor(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.floor(canvas.clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    };

    const draw = (now: number) => {
      if (!active) return;
      resize();
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform1f(timeLocation, reducedMotion ? 0 : (now - start) / 1000);
      gl.uniform1f(aspectLocation, canvas.width / Math.max(canvas.height, 1));
      gl.drawElements(gl.TRIANGLES, geometry.indices.length, gl.UNSIGNED_SHORT, 0);
      if (!reducedMotion) frame = requestAnimationFrame(draw);
    };

    const visibility = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (active) draw(performance.now());
    }, { rootMargin: "140px" });

    const onContextLost = (event: Event) => {
      event.preventDefault();
      active = false;
      cancelAnimationFrame(frame);
      canvas.dataset.fallback = "true";
    };
    const onContextRestored = () => {
      active = false;
      cancelAnimationFrame(frame);
      canvas.dataset.fallback = "true";
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    visibility.observe(canvas);
    resize();

    return () => {
      active = false;
      cancelAnimationFrame(frame);
      visibility.disconnect();
      resizeObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      gl.deleteBuffer(positionBuffer);
      gl.deleteBuffer(normalBuffer);
      gl.deleteBuffer(uvBuffer);
      gl.deleteBuffer(indexBuffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    };
  }, []);

  return <canvas ref={canvasRef} className="high-poly-fabric-mesh" aria-hidden="true" data-fallback="false" />;
}
