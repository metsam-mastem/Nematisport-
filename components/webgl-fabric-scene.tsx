"use client";

import { useEffect, useRef } from "react";

const vertexSource = `#version 300 es
in vec2 position;
out vec2 uv;
void main() {
  uv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const fragmentSource = `#version 300 es
precision highp float;
in vec2 uv;
uniform float time;
uniform vec2 resolution;
out vec4 outColor;
void main() {
  vec2 p = (uv - 0.5) * vec2(resolution.x / max(resolution.y, 1.0), 1.0);
  float wave = sin(p.x * 7.0 + time * 0.35 + sin(p.y * 5.0)) * 0.035;
  float thread = sin((p.y + wave) * 92.0 + sin(p.x * 9.0 + time * 0.2) * 2.0);
  float crossThread = sin((p.x + wave) * 70.0);
  float weave = smoothstep(0.82, 1.0, abs(thread * crossThread));
  float rings = sin(length(p - vec2(0.18, -0.05)) * 18.0 - time * 0.45);
  float glow = exp(-length(p - vec2(0.18, -0.05)) * 2.4);
  vec3 deep = vec3(0.035, 0.075, 0.11);
  vec3 teal = vec3(0.04, 0.48, 0.49);
  vec3 lapis = vec3(0.09, 0.22, 0.46);
  vec3 saffron = vec3(0.96, 0.61, 0.20);
  vec3 color = mix(deep, lapis, smoothstep(-0.7, 0.6, p.x - p.y));
  color = mix(color, teal, glow * 0.48 + max(rings, 0.0) * 0.08);
  color += saffron * weave * 0.12;
  color *= 0.72 + 0.28 * smoothstep(-0.8, 0.8, p.y);
  outColor = vec4(color, 1.0);
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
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

export default function WebGLFabricScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = "connection" in navigator && Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
    if (reduced || saveData) { canvas.dataset.fallback = "true"; return; }
    if (!("IntersectionObserver" in window) || !("ResizeObserver" in window)) { canvas.dataset.fallback = "true"; return; }

    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) {
      canvas.dataset.fallback = "true";
      return;
    }
    const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
    if (!vertex || !fragment) {
      canvas.dataset.fallback = "true";
      return;
    }
    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      canvas.dataset.fallback = "true";
      return;
    }
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    gl.useProgram(program);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const timeLocation = gl.getUniformLocation(program, "time");
    const resolutionLocation = gl.getUniformLocation(program, "resolution");

    let frame = 0;
    let active = false;
    const start = performance.now();
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.35);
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
      gl.useProgram(program);
      gl.uniform1f(timeLocation, (now - start) / 1000);
      gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      frame = requestAnimationFrame(draw);
    };
    const visibility = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (active) frame = requestAnimationFrame(draw);
    }, { rootMargin: "120px" });
    visibility.observe(canvas);
    const onLost = (event: Event) => {
      event.preventDefault();
      active = false;
      cancelAnimationFrame(frame);
      canvas.dataset.fallback = "true";
    };
    canvas.addEventListener("webglcontextlost", onLost);
    const onRestore = () => {
      // A restored context invalidates the old program and buffers; keep the CSS fallback until remount.
      canvas.dataset.fallback = "true";
      active = false;
      cancelAnimationFrame(frame);
    };
    canvas.addEventListener("webglcontextrestored", onRestore);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resize();
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      visibility.disconnect();
      resizeObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestore);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    };
  }, []);

  return <canvas ref={canvasRef} className="fabric-scene" aria-hidden="true" data-fallback="false" />;
}
