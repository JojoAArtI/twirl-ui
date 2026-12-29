"use client";
import { useEffect, useRef } from "react";

export type LiquidImageProps = {
  src?: string;
  alt?: string;
  /** How far the picture is dragged along. */
  strength?: number;
  /** Size of the brush, as a share of the height. */
  radius?: number;
  /** How long the liquid takes to settle, in seconds. */
  settle?: number;
  /** Color fringes in the wake. */
  fringe?: boolean;
  /** Stirs itself until a pointer arrives. */
  autoplay?: boolean;
  className?: string;
};

const TRAIL = 16;
const FRAG = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D img;uniform vec2 res,fit;uniform vec4 trail[${TRAIL}];uniform float radius,fringe;
void main(){
  vec2 uv=gl_FragCoord.xy/res,push=vec2(0.);float asp=res.x/res.y;
  for(int i=0;i<${TRAIL};i++){vec2 d=(uv-trail[i].xy)*vec2(asp,1.);push+=trail[i].zw*exp(-dot(d,d)/(radius*radius));}
  vec2 s=(uv-push-.5)*fit+.5;s.y=1.-s.y;vec2 k=push*fit*vec2(1.,-1.)*.18*fringe;
  o=vec4(texture(img,s+k).r,texture(img,s).g,texture(img,s-k).b,1.);
}`;

/** A picture that behaves like paint: drag the pointer through it and it smears, then settles. */
export function LiquidImage({ src = "/demo/05.webp", alt = "", strength = 1, radius = 0.16, settle = 1.2, fringe = true, autoplay = true, className = "" }: LiquidImageProps) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef({ strength, radius, settle, fringe, autoplay });
  live.current = { strength, radius, settle, fringe, autoplay };

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; // the plain image below stays
    const box = host.current!, c = document.createElement("canvas"), gl = c.getContext("webgl2");
    if (!gl) return;
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    const p = gl.createProgram()!;
    for (const [type, code] of [[gl.VERTEX_SHADER, "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}"], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const at = (n: string) => gl.getUniformLocation(p, n);

    const trail = new Float32Array(TRAIL * 4);
    let slot = 0, raf = 0, last = 0, visible = false, ready = false, touched = false, px = 0, py = 0;
    const stir = (x: number, y: number) => {
      const s = live.current.strength * 0.9;
      const clamp = (v: number) => Math.max(-0.09, Math.min(0.09, v * s));
      trail.set([x, y, clamp(x - px), clamp(y - py)], slot * 4);
      slot = (slot + 1) % TRAIL; px = x; py = y;
    };

    const img = new Image();
    img.crossOrigin = "anonymous"; // WebGL only reads remote images that allow it
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      ready = true; size(); box.append(c);
    };
    img.src = src;

    function size() {
      const d = Math.min(devicePixelRatio, 2), w = box.clientWidth, h = box.clientHeight;
      c.width = Math.max(1, w * d); c.height = Math.max(1, h * d);
      gl!.viewport(0, 0, c.width, c.height);
      if (!ready) return;
      const k = w / h / (img.width / img.height); // same crop as object-fit: cover
      gl!.uniform2f(at("fit"), Math.min(k, 1), Math.min(1 / k, 1));
      gl!.uniform2f(at("res"), c.width, c.height);
    }
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05), o = live.current; last = now;
      if (o.autoplay && !touched && ready) stir(0.5 + Math.sin(now / 900) * 0.3, 0.5 + Math.sin(now / 610) * 0.28);
      const keep = Math.exp((-dt * 4) / Math.max(o.settle, 0.05));
      for (let i = 0; i < TRAIL; i++) { trail[i * 4 + 2] *= keep; trail[i * 4 + 3] *= keep; }
      if (ready) {
        gl.uniform4fv(at("trail"), trail); gl.uniform1f(at("radius"), o.radius); gl.uniform1f(at("fringe"), o.fringe ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      raf = visible ? requestAnimationFrame(frame) : 0;
    };
    const move = (e: PointerEvent) => {
      const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
      if (!touched) { touched = true; px = x; py = y; }
      stir(x, y);
    };
    const enter = (e: PointerEvent) => { const r = box.getBoundingClientRect(); px = (e.clientX - r.left) / r.width; py = 1 - (e.clientY - r.top) / r.height; };
    box.addEventListener("pointerenter", enter); box.addEventListener("pointermove", move);
    const ro = new ResizeObserver(size); ro.observe(box);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); });
    io.observe(box);
    return () => { visible = false; img.onload = null; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); box.removeEventListener("pointerenter", enter); box.removeEventListener("pointermove", move); gl.getExtension("WEBGL_lose_context")?.loseContext(); c.remove(); };
  }, [src]);

  return (
    <div ref={host} className={`relative aspect-[4/3] w-full max-w-2xl overflow-hidden rounded-[var(--twirl-radius,16px)] ${className}`}>
      <img src={src} alt={alt} className="absolute inset-0 h-full w-full object-cover" />
    </div>
  );
}
