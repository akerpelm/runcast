/** Small shared WebGL2 plumbing for the two scenes. */
export type Frame = { x0: number; x1: number; ground: number; height: number };
export type SceneRenderer<T> = {
  set: (target: T, animate: boolean) => void;
  destroy: () => void;
};

export function createProgram(gl: WebGL2RenderingContext, vert: string, frag: string): WebGLProgram {
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("No shader");
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\n${src}`);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const logs = gl.getAttachedShaders(program)?.map((s) => gl.getShaderInfoLog(s)).join("\n");
    throw new Error(`Shader failed: ${logs || gl.getProgramInfoLog(program)}`);
  }
  return program;
}

export function uniforms(gl: WebGL2RenderingContext, program: WebGLProgram) {
  const cache = new Map<string, WebGLUniformLocation | null>();
  return (name: string) => {
    if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name));
    return cache.get(name) ?? null;
  };
}

/** Match the drawing buffer to the element, capped so big screens stay cheap. */
export function fitCanvas(canvas: HTMLCanvasElement, maxPixels: number): { w: number; h: number; ratio: number } {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(maxPixels / Math.max(1, w * h)));
  const bw = Math.max(1, Math.round(w * ratio));
  const bh = Math.max(1, Math.round(h * ratio));
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
  return { w, h, ratio };
}

/** Runs `step` each frame until it reports it has settled, then stops: no idle drawing. */
export function createLoop(step: (dt: number) => boolean) {
  let id = 0;
  let last = 0;
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    id = step(dt) ? 0 : requestAnimationFrame(tick);
  };
  return {
    wake: () => {
      if (id) return;
      last = performance.now();
      id = requestAnimationFrame(tick);
    },
    stop: () => {
      cancelAnimationFrame(id);
      id = 0;
    },
  };
}
