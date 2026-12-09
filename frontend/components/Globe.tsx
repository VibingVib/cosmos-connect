"use client";
import { useEffect, useRef } from "react";
import { isCalm, onCalm } from "@/lib/calm";

const VERT = `#version 300 es
in vec2 a; out vec2 p; uniform float reach;
void main() { p = a * reach; gl_Position = vec4(a, 0., 1.); }`;
/** Wraps a flat planet map around a ball, lights it from the upper left, and adds Saturn's rings when asked. */
const FRAG = `#version 300 es
precision highp float;
in vec2 p; out vec4 result;
uniform sampler2D map; uniform float turn, tilt, lean, vivid, gain, rings; uniform vec3 tint;
const float PI = 3.14159265;
const vec3 LIGHT = vec3(-.46, .56, .69);
vec4 over(vec4 top, vec4 under) { return top + under * (1. - top.a); }
void main() {
  float d = length(p), px = fwidth(p.x);
  float ct = cos(tilt), st = sin(tilt), cl = cos(lean), sl = sin(lean);
  vec3 ax = vec3(ct, st, 0.), ay = vec3(-st * cl, ct * cl, sl), az = vec3(st * sl, -ct * sl, cl);
  vec3 n = vec3(p, sqrt(max(0., 1. - d * d)));
  vec3 q = vec3(dot(ax, n), dot(ay, n), dot(az, n));
  float u = atan(q.x, q.z) / (2. * PI) - turn, a = fract(u), b = fract(u + .5) - .5;
  vec3 c = texture(map, vec2(fwidth(a) <= fwidth(b) + 1e-5 ? a : b, asin(clamp(q.y, -1., 1.)) / PI + .5)).rgb;
  c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, vivid) * gain * tint * mix(.34, 1.14, smoothstep(-.4, .95, dot(n, LIGHT)));
  float ball = clamp((1. - d) / px + .5, 0., 1.);
  vec4 o = vec4(clamp(c, 0., 1.) * ball, ball);
  if (rings > .5) {
    vec3 P = vec3(p, -dot(ay.xy, p) / ay.z);
    float r = length(P), w = fwidth(r);
    float band = smoothstep(1.24 - w, 1.24 + w, r) * .45 + smoothstep(1.52 - w, 1.52 + w, r) * .5 - smoothstep(1.95 - w, 1.95 + w, r) * .85 + smoothstep(2.03 - w, 2.03 + w, r) * .7 - smoothstep(2.27 - w, 2.27 + w, r) * .8;
    band = clamp(band, 0., 1.);
    vec3 ice = mix(vec3(.86, .66, .4), vec3(1., .91, .72), .5 + .5 * sin(r * 34.) * sin(r * 13.));
    float along = dot(P, LIGHT);
    if (along < 0. && length(P - along * LIGHT) < 1.) ice *= .35;
    vec4 ring = vec4(ice * band, band);
    o = P.z > 0. ? over(ring, o) : over(o, ring);
  }
  result = o;
}`;

/** Globes get ready one at a time, before they come into view, so scrolling stays smooth. */
let queue: Promise<void> = Promise.resolve();

interface Props { map: string; color: string; seconds?: number; tilt?: number; lean?: number; vivid?: number; gain?: number; tint?: string; rings?: boolean; from?: number; drag?: boolean; onDrag?: () => void; label?: string; className?: string }
/** A planet that really turns. Until its map loads, or without WebGL, it's a shaded disc in the planet's colour. */
export function Globe({ map, color, seconds = 24, tilt = -0.3, lean = 0.25, vivid = 1.5, gain = 1.12, tint = "1 1 1", rings = false, from = 0, drag = false, onDrag, label, className = "" }: Props) {
  const box = useRef<HTMLSpanElement>(null), told = useRef(onDrag);
  told.current = onDrag;
  useEffect(() => {
    const el = box.current!, canvas = document.createElement("canvas");
    canvas.className = "pointer-events-none absolute opacity-0 transition-opacity duration-700";
    const reach = rings ? 2.3 : 1.004;
    Object.assign(canvas.style, { inset: `${(1 - reach) * 50}%`, width: `${reach * 100}%`, height: `${reach * 100}%`, maxWidth: "none" });
    el.append(canvas);
    let gl: WebGL2RenderingContext | null = null, spot: WebGLUniformLocation | null = null, raf = 0, seen = false, ready = false, gone = false, started = false;
    let turn = from, last = 0, held = false, x = 0, push = 0;
    const base = 1 / seconds;

    function paint() {
      if (!gl) return;
      const size = Math.min(1500, Math.round(el.clientWidth * reach * Math.min(2, devicePixelRatio)));
      if (size && canvas.width !== size) { canvas.width = canvas.height = size; gl.viewport(0, 0, size, size); }
      gl.uniform1f(spot, turn); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function frame(now: number) {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0, calm = isCalm();
      last = now;
      if (!held) { turn += (push + (calm ? 0 : base)) * dt; push *= Math.exp(-dt * 1.6); }
      paint();
      raf = seen && ready && (!calm || held || Math.abs(push) > 0.002) ? requestAnimationFrame(frame) : 0;
    }
    const wake = () => { if (!raf && seen && ready) { last = 0; raf = requestAnimationFrame(frame); } };

    async function start() {
      let image: ImageBitmap;
      try { image = await createImageBitmap(await (await fetch(`/_next/image?url=${encodeURIComponent(`/textures/${map}.jpg`)}&w=1920&q=75`)).blob(), { imageOrientation: "flipY" }); } catch { return; }
      await new Promise(requestAnimationFrame);
      if (gone) return image.close();
      gl = canvas.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "low-power" });
      if (!gl) return;
      const g = gl, program = g.createProgram()!;
      for (const [type, source] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) { const s = g.createShader(type)!; g.shaderSource(s, source); g.compileShader(s); g.attachShader(program, s); }
      g.linkProgram(program);
      const later = g.getExtension("KHR_parallel_shader_compile");
      while (later && !gone && !g.getProgramParameter(program, later.COMPLETION_STATUS_KHR)) await new Promise(requestAnimationFrame);
      if (gone) return image.close();
      if (!g.getProgramParameter(program, g.LINK_STATUS)) { gl = null; return; }
      g.useProgram(program);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
      const a = g.getAttribLocation(program, "a"); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
      g.bindTexture(g.TEXTURE_2D, g.createTexture());
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, image); image.close(); g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      for (const [name, value] of Object.entries({ reach, tilt, lean, vivid, gain, rings: rings ? 1 : 0 })) g.uniform1f(g.getUniformLocation(program, name), value);
      const [r, gr, b] = tint.split(" ").map(Number); g.uniform3f(g.getUniformLocation(program, "tint"), r!, gr!, b!);
      spot = g.getUniformLocation(program, "turn");
      ready = true; paint(); canvas.style.opacity = "1"; el.dataset.ready = ""; wake();
    }
    const lost = () => { ready = false; canvas.style.opacity = "0"; delete el.dataset.ready; };
    canvas.addEventListener("webglcontextlost", lost);
    const look = new IntersectionObserver(([e]) => { seen = e!.isIntersecting; wake(); }, { rootMargin: "120px" });
    const near = new IntersectionObserver(([e]) => { if (e!.isIntersecting && !started) { started = true; near.disconnect(); queue = queue.then(() => (gone ? undefined : start())); } }, { rootMargin: "160% 0px" });
    const fit = new ResizeObserver(() => { if (ready) paint(); });
    look.observe(el); near.observe(el); fit.observe(el);
    const off = onCalm(wake);

    const grab = (e: PointerEvent) => { held = true; x = e.clientX; push = 0; el.setPointerCapture(e.pointerId); wake(); told.current?.(); };
    const pull = (e: PointerEvent) => { if (!held) return; const by = (e.clientX - x) / (el.clientWidth * 2.4); x = e.clientX; turn += by; push = Math.max(-1.2, Math.min(1.2, push * 0.6 + by * 24)); };
    const drop = () => { held = false; };
    if (drag) { el.addEventListener("pointerdown", grab); el.addEventListener("pointermove", pull); el.addEventListener("pointerup", drop); el.addEventListener("pointercancel", drop); }
    return () => {
      gone = true; cancelAnimationFrame(raf); look.disconnect(); near.disconnect(); fit.disconnect(); off();
      canvas.removeEventListener("webglcontextlost", lost); gl?.getExtension("WEBGL_lose_context")?.loseContext(); canvas.remove(); delete el.dataset.ready;
      el.removeEventListener("pointerdown", grab); el.removeEventListener("pointermove", pull); el.removeEventListener("pointerup", drop); el.removeEventListener("pointercancel", drop);
    };
  }, [map, seconds, tilt, lean, vivid, gain, tint, rings, from, drag]);
  return (
    <span ref={box} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} className={`group/globe relative block aspect-square ${drag ? "cursor-grab touch-pan-y select-none active:cursor-grabbing" : ""} ${className}`}>
      <span className="absolute inset-[0.5%] rounded-full transition-opacity delay-500 duration-300 group-data-ready/globe:opacity-0" style={{ background: `radial-gradient(circle at 30% 24%, ${color}, color-mix(in srgb, ${color} 18%, #000) 82%)` }} />
    </span>
  );
}
