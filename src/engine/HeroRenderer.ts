import { Env } from "../core/Env";
import { MathUtil } from "../core/math";
import { Ticker } from "../core/Ticker";
import { GlitchField } from "./GlitchField";

const VERT = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

/**
 * A mesh fabric under one light. Two thread densities are warped by layered
 * noise, pulled by the pointer, and sampled once per colour channel with a
 * tiny offset, so the weave always carries a chromatic fringe that grows with
 * the glitch level. Rows of the image tear sideways during bursts.
 */
const FRAG = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_pointer;
uniform float u_press;
uniform float u_glitch;
uniform float u_burst;

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 4; i++) {
    s += a * vnoise(p);
    p = p * 2.03 + 17.1;
    a *= 0.5;
  }
  return s;
}

vec2 fabric(vec2 p, float t, vec2 ptr) {
  float n1 = fbm(p * 0.9 + vec2(0.0, t * 0.07));
  float n2 = fbm(p * 0.9 + vec2(5.2, 1.3) - vec2(t * 0.05, 0.0));
  vec2 q = p + (vec2(n1, n2) - 0.5) * 0.95;
  vec2 d = p - ptr;
  q -= d * exp(-dot(d, d) * 2.2) * (0.32 + 0.38 * u_press);
  q.y += sin(p.x * 1.4 + t * 0.35) * 0.08;
  return q;
}

float wire(vec2 q, float dens, float w) {
  vec2 g = q * dens;
  vec2 f = abs(fract(g - 0.5) - 0.5) / max(fwidth(g), vec2(1e-4));
  return 1.0 - smoothstep(0.0, w, min(f.x, f.y));
}

void main() {
  vec2 uv = v_uv;
  float asp = u_res.x / u_res.y;
  vec2 p = (uv - 0.5) * vec2(asp, 1.0) * 2.0;
  vec2 ptr = (u_pointer - 0.5) * vec2(asp, 1.0) * 2.0;
  float t = u_time;

  // Row tearing.
  float row = floor(uv.y * 26.0);
  float tick = floor(t * 9.0);
  float rnd = hash21(vec2(row, tick));
  float hit = step(1.0 - (0.025 + u_glitch * 0.4), rnd);
  float shift = (hash21(vec2(row + 3.1, tick)) - 0.5) * 0.4 * hit * (0.35 + u_glitch);
  p.x += shift * asp;

  float disp = 0.004 + u_glitch * 0.05 + hit * 0.014;
  vec3 m = vec3(0.0);
  float fineMid = 0.0;
  for (int c = 0; c < 3; c++) {
    float k = float(c) - 1.0;
    vec2 q = fabric(p + vec2(k, k * 0.4) * disp, t, ptr);
    float fine = wire(q, 6.0, 1.1);
    float coarse = wire(q, 1.5, 1.7);
    m[c] = fine * 0.38 + coarse * 0.6;
    if (c == 1) fineMid = fine;
  }

  // The single light, upper right, and the phosphene ring around it.
  vec2 lp = vec2(0.55 * asp, 0.42);
  float rl = length(p - lp);
  float light = exp(-rl * rl * 0.5);
  float ringR = 0.62 + 0.04 * sin(t * 0.5) + (fbm(p * 2.0 + t * 0.1) - 0.5) * 0.12;
  float ring = smoothstep(0.012, 0.0, abs(rl - ringR)) * 0.28;

  vec3 bone = vec3(0.90, 0.89, 0.85);
  float lum = (m.r + m.g + m.b) / 3.0;
  vec3 mm = mix(vec3(lum), m, 0.35 + 0.65 * u_glitch);
  vec3 col = mm * bone * (0.08 + 0.95 * light);
  col += ring * vec3(0.58, 0.74, 0.85) * (0.4 + light);

  // Dispersion fire on torn rows.
  vec3 fire = mix(vec3(0.43, 0.91, 1.0), vec3(1.0, 0.59, 0.84), step(0.5, hash21(vec2(row, tick + 9.0))));
  col += hit * fineMid * fire * 0.3 * (0.4 + light);

  col += (hash21(gl_FragCoord.xy + fract(t) * 91.0) - 0.5) * 0.03;
  col *= smoothstep(1.55, 0.25, length(p * vec2(0.62, 0.92)));
  col += vec3(0.031, 0.035, 0.043);
  outColor = vec4(col, 1.0);
}`;

interface Uniforms {
  res: WebGLUniformLocation | null;
  time: WebGLUniformLocation | null;
  pointer: WebGLUniformLocation | null;
  press: WebGLUniformLocation | null;
  glitch: WebGLUniformLocation | null;
  burst: WebGLUniformLocation | null;
}

/** Full screen WebGL2 renderer for the landing hero. */
export class HeroRenderer {
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private uniforms: Uniforms | null = null;
  private stopTicker: (() => void) | null = null;
  private visible = true;
  private disposed = false;
  private quality = 1;
  private slowFrames = 0;
  private time = Math.random() * 40;
  private pointerX = 0.62;
  private pointerY = 0.6;
  private targetX = 0.62;
  private targetY = 0.6;
  private press = 0;
  private pressTarget = 0;
  private width = 1;
  private height = 1;

  private readonly canvas: HTMLCanvasElement;
  private readonly host: HTMLElement;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    this.canvas = canvas;
    this.host = host;
  }

  /** Returns false when WebGL2 is unavailable so the caller can show a fallback. */
  start(): boolean {
    if (!this.build()) return false;
    this.canvas.addEventListener("webglcontextlost", this.onLost);
    this.canvas.addEventListener("webglcontextrestored", this.onRestored);
    this.host.addEventListener("pointermove", this.onMove, { passive: true });
    this.host.addEventListener("pointerdown", this.onDown, { passive: true });
    window.addEventListener("pointerup", this.onUp, { passive: true });
    window.addEventListener("resize", this.resize);
    document.addEventListener("visibilitychange", this.onVisibility);
    this.resize();
    if (Env.reducedMotion) {
      this.draw(0);
    } else {
      this.stopTicker = Ticker.shared.add(this.frame);
    }
    return true;
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
  }

  dispose(): void {
    this.disposed = true;
    this.stopTicker?.();
    this.stopTicker = null;
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
    this.host.removeEventListener("pointermove", this.onMove);
    this.host.removeEventListener("pointerdown", this.onDown);
    window.removeEventListener("pointerup", this.onUp);
    window.removeEventListener("resize", this.resize);
    document.removeEventListener("visibilitychange", this.onVisibility);
    if (this.gl && this.program) this.gl.deleteProgram(this.program);
    this.gl = null;
    this.program = null;
  }

  private build(): boolean {
    const gl = this.canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) return false;
    const vs = this.compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = this.compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return false;
    const program = gl.createProgram();
    if (!program) return false;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.bindAttribLocation(program, 0, "a_pos");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn(gl.getProgramInfoLog(program));
      return false;
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    this.gl = gl;
    this.program = program;
    this.uniforms = {
      res: gl.getUniformLocation(program, "u_res"),
      time: gl.getUniformLocation(program, "u_time"),
      pointer: gl.getUniformLocation(program, "u_pointer"),
      press: gl.getUniformLocation(program, "u_press"),
      glitch: gl.getUniformLocation(program, "u_glitch"),
      burst: gl.getUniformLocation(program, "u_burst"),
    };
    return true;
  }

  private compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn(gl.getShaderInfoLog(shader));
      return null;
    }
    return shader;
  }

  private readonly resize = (): void => {
    const rect = this.host.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * this.quality;
    this.width = Math.max(2, Math.round(rect.width * dpr));
    this.height = Math.max(2, Math.round(rect.height * dpr));
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    if (Env.reducedMotion && this.gl) this.draw(0);
  };

  private readonly onMove = (e: PointerEvent): void => {
    const r = this.host.getBoundingClientRect();
    this.targetX = MathUtil.clamp((e.clientX - r.left) / r.width);
    this.targetY = MathUtil.clamp(1 - (e.clientY - r.top) / r.height);
  };
  private readonly onDown = (): void => {
    this.pressTarget = 1;
    GlitchField.shared.kick(0.5);
  };
  private readonly onUp = (): void => {
    this.pressTarget = 0;
  };
  private readonly onVisibility = (): void => {
    this.visible = !document.hidden;
  };
  private readonly onLost = (e: Event): void => {
    e.preventDefault();
    this.stopTicker?.();
    this.stopTicker = null;
  };
  private readonly onRestored = (): void => {
    if (this.disposed) return;
    if (this.build()) {
      this.resize();
      this.stopTicker = Ticker.shared.add(this.frame);
    }
  };

  private readonly frame = (dt: number): void => {
    if (!this.visible || !this.gl) return;
    this.time += dt;
    this.pointerX = MathUtil.damp(this.pointerX, this.targetX, 4, dt);
    this.pointerY = MathUtil.damp(this.pointerY, this.targetY, 4, dt);
    this.press = MathUtil.damp(this.press, this.pressTarget, 7, dt);
    const t0 = performance.now();
    this.draw(this.time);
    this.adapt(performance.now() - t0, dt);
  };

  /** Drops render resolution if frames stay slow, so low end phones keep 60fps feel. */
  private adapt(cost: number, dt: number): void {
    const slow = dt > 0.026 || cost > 12;
    this.slowFrames = slow ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1);
    if (this.slowFrames > 45 && this.quality > 0.5) {
      this.quality = Math.max(0.5, this.quality - 0.15);
      this.slowFrames = 0;
      this.resize();
    }
  }

  private draw(time: number): void {
    const gl = this.gl;
    const u = this.uniforms;
    if (!gl || !u || !this.program) return;
    const field = GlitchField.shared;
    gl.viewport(0, 0, this.width, this.height);
    gl.useProgram(this.program);
    gl.uniform2f(u.res, this.width, this.height);
    gl.uniform1f(u.time, time);
    gl.uniform2f(u.pointer, this.pointerX, this.pointerY);
    gl.uniform1f(u.press, this.press);
    gl.uniform1f(u.glitch, field.level);
    gl.uniform1f(u.burst, field.burst);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
