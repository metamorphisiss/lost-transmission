'use client';
import { useEffect, useRef } from 'react';
import { useReducedMotion } from '@/lib/hooks';

const FRAG = `
precision mediump float;
uniform vec2 r; uniform float t; uniform float stir; uniform vec2 m;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(h(i), h(i+vec2(1,0)), u.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a*n(p); p *= 2.03; a *= .5; } return s; }
void main(){
  vec2 uv = gl_FragCoord.xy / r.y;
  vec2 q = uv * 1.6 + vec2(0., t*.015);
  vec2 w = vec2(fbm(q + t*.02 + stir*.3), fbm(q + 5.2 - t*.018));
  float f = fbm(q*1.2 + 3.*w + (m - .5)*.4);
  // thin drifting threads, like smoke in an empty studio
  float threads = smoothstep(.02, .0, abs(fract(f*6. + t*.01) - .5) - .47);
  float glow = smoothstep(.55, 1.05, f);
  vec3 col = vec3(.07,.035,.045) + vec3(.55,.45,.42)*threads*.22 + vec3(.6,.12,.14)*glow*.12;
  float vig = smoothstep(1.25, .25, length(gl_FragCoord.xy/r - .5));
  gl_FragColor = vec4(col * vig, 1.);
}`;

/** Dark-style drifting smoke threads behind the whole 404. Scrolling stirs them. */
export function Smoke() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const c = ref.current!;
    const gl = c.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) return;
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(p);
    gl.useProgram(p);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(p, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(p, 'r'), uT = gl.getUniformLocation(p, 't'), uS = gl.getUniformLocation(p, 'stir'), uM = gl.getUniformLocation(p, 'm');
    const scale = 0.5; // half resolution: it is smoke, it can be soft
    const resize = () => { c.width = innerWidth * scale; c.height = innerHeight * scale; gl.viewport(0, 0, c.width, c.height); };
    resize();
    addEventListener('resize', resize);
    let stir = 0, lastY = scrollY, mx = 0.5, my = 0.5, raf = 0;
    const onMove = (e: PointerEvent) => { mx = e.clientX / innerWidth; my = 1 - e.clientY / innerHeight; };
    addEventListener('pointermove', onMove);
    const t0 = performance.now();
    let lastDraw = 0;
    const draw = (now = 0) => {
      if (now - lastDraw < 33 && lastDraw) { raf = requestAnimationFrame(draw); return; } // ~30 fps is plenty for smoke
      lastDraw = now;
      stir += (Math.abs(scrollY - lastY) * 0.01 - stir) * 0.05 + 0.0005;
      lastY = scrollY;
      gl.uniform2f(uR, c.width, c.height);
      gl.uniform1f(uT, reduced ? 10 : (performance.now() - t0) / 1000);
      gl.uniform1f(uS, stir);
      gl.uniform2f(uM, mx, my);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduced && !document.hidden) raf = requestAnimationFrame(draw);
      else if (!reduced) setTimeout(() => { raf = requestAnimationFrame(draw); }, 500);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); removeEventListener('pointermove', onMove); };
  }, [reduced]);
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />;
}
