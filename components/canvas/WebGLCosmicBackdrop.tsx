"use client";

import { useEffect, useRef } from "react";

interface WebGLCosmicBackdropProps {
  viewport: { x: number; y: number; zoom: number };
  pulseTimestamp: number;
  highlightActive: boolean;
}

const VERTEX_SHADER = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 v_uv;
  uniform vec2 u_resolution;
  uniform float u_time;
  uniform vec2 u_pan;
  uniform float u_pulse;
  uniform float u_highlight;

  void main() {
    vec2 centered = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);

    // Pure crisp editorial paper white (#ffffff)
    vec3 color = vec3(1.0, 1.0, 1.0);

    // Whisper-soft warm archival paper tint on active highlight
    if (u_highlight > 0.5) {
      float radial = smoothstep(1.2, 0.0, length(centered));
      color = mix(color, vec3(0.985, 0.982, 0.972), radial * 0.65);
    }

    // Refined glass ripple wave on phase change or AI highlight
    if (u_pulse > 0.0 && u_pulse < 1.0) {
      float r = u_pulse * 1.4;
      float ringDist = abs(length(centered) - r);
      float ring = smoothstep(0.038, 0.0, ringDist) * (1.0 - u_pulse);
      color -= vec3(0.025, 0.022, 0.018) * ring;
    }

    gl_FragColor = vec4(color, 1.0);
  }
`;

export function WebGLCosmicBackdrop({
  viewport,
  pulseTimestamp,
  highlightActive,
}: WebGLCosmicBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ viewport, pulseTimestamp, highlightActive });

  useEffect(() => {
    stateRef.current = { viewport, pulseTimestamp, highlightActive };
  }, [viewport, pulseTimestamp, highlightActive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      powerPreference: "low-power",
    });
    if (!gl) return;

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "u_resolution");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uPan = gl.getUniformLocation(program, "u_pan");
    const uPulse = gl.getUniformLocation(program, "u_pulse");
    const uHighlight = gl.getUniformLocation(program, "u_highlight");

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };

    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      resize();
      const { viewport: vp, pulseTimestamp: pulseTs, highlightActive: hl } =
        stateRef.current;

      const elapsed = reducedMotion ? 0 : (now - start) / 1000;
      const pulseAge =
        pulseTs > 0 && !reducedMotion ? (Date.now() - pulseTs) / 950 : -1;
      const pulse = pulseAge >= 0 && pulseAge <= 1 ? pulseAge : 0;

      gl.useProgram(program);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uPan, vp.x, vp.y);
      gl.uniform1f(uPulse, pulse);
      gl.uniform1f(uHighlight, hl ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!reducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
