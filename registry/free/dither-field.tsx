"use client";
import { useEffect, useRef, type ReactNode } from "react";

export type DitherFieldProps = {
  background?: string;
  color?: string;
  /** Second tone, used in the brightest crests. */
  accent?: string;
  /** Print pattern. */
  pattern?: "bayer" | "dots" | "lines";
  /** Size of one printed cell in px. */
  pixel?: number;
  speed?: number;
  /** Overall ink coverage, 0-1. */
  density?: number;
  children?: ReactNode;
  className?: string;
};

const PATTERNS = ["bayer", "dots", "lines"] as const;
const FRAG = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
float bayer(vec2 p){float v=0.;for(int i=0;i<3;i++){vec2 b=mod(floor(p),2.);v=v*4.;v+=b.x*(1.-b.y)*2.+(1.-b.x)*b.y*3.+b.x*b.y;p/=2.;}return v/64.;}
void main(){
  float px=pixel*dpr;
  vec2 cell=floor(gl_FragCoord.xy/px),mid=(cell+.5)*px,f=fract(gl_FragCoord.xy/px)-.5;
  vec2 p=(mid-.5*res)/res.y,m=(mouse-.5)*vec2(res.x/res.y,1.);
  float t=time*.25;
  float w=fbm(p*2.2+vec2(t*.5,-t*.3)+fbm(p*1.6-t*.4));
  float v=w*1.15-.12+sin(p.x*3.+p.y*4.+t*2.+w*5.)*.16+(density-.5)*.9;
  v+=.35*exp(-dot(p-m,p-m)*14.);
  float on;
  if(pattern<.5)on=step(bayer(cell)+.008,v);
  else if(pattern<1.5)on=smoothstep(.06,-.06,length(f)-clamp(v,0.,1.)*.68);
  else on=smoothstep(.06,-.06,abs(f.y)-clamp(v,0.,1.)*.5);
  vec3 tone=mix(c1,c2,smoothstep(.62,.8,v));
  o=vec4(mix(c0,tone,on),1.);
}`;

export function DitherField({ background = "var(--twirl-bg,#f6f6f6)", color = "var(--twirl-fg,#1a1a1a)", accent = "var(--twirl-accent,#ff5a1f)", pattern = "bayer", pixel = 5, speed = 1, density = 0.4, children, className = "" }: DitherFieldProps) {
  const ref = useShader(FRAG, 3, { pattern: PATTERNS.indexOf(pattern), pixel, speed, density });
  return (
    <section className={`relative isolate h-[480px] w-full overflow-hidden ${className}`} style={{ background }}>
      <div ref={ref} aria-hidden className="absolute inset-0 -z-10">{[background, color, accent].map((color, i) => <i key={i} hidden style={{ color }} />)}</div>
      <div className="grid h-full place-items-center px-6">
        {children ?? <h2 className="bg-[var(--twirl-bg,#f6f6f6)] px-6 pb-3 pt-1 text-center text-5xl font-extrabold tracking-[-0.04em] text-[var(--twirl-fg,#1a1a1a)] md:text-7xl">One bit at a time</h2>}
      </div>
    </section>
  );
}

/**
 * Draws a fragment shader over the whole element. Colors arrive as c0, c1…, the pointer as mouse (0-1, y up).
 * Pauses off screen, follows theme changes, and holds a still frame for reduced motion.
 */
function useShader(frag: string, colors: number, uniforms: Record<string, number>) {
  const ref = useRef<HTMLDivElement>(null);
  const live = useRef(uniforms);
  live.current = uniforms;
  useEffect(() => {
    const host = ref.current!, c = document.createElement("canvas"), gl = c.getContext("webgl2");
    if (!gl) return; // the background color stays as the fallback
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    host.append(c);
    const p = gl.createProgram()!;
    const head = `#version 300 es\nprecision highp float;out vec4 o;uniform vec2 res,mouse;uniform float time,dpr;${Array.from({ length: colors }, (_, i) => `uniform vec3 c${i};`).join("")}${Object.keys(live.current).map((k) => `uniform float ${k};`).join("")}`;
    for (const [type, src] of [[gl.VERTEX_SHADER, "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}"], [gl.FRAGMENT_SHADER, head + frag]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p), gl.getAttachedShaders(p)!.map((s) => gl.getShaderInfoLog(s))); c.remove(); return; }
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const at = (n: string) => gl.getUniformLocation(p, n);

    // Any CSS color works, variables included: the hidden swatches resolve it, a 1px canvas turns it into RGB.
    const ink = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!, seen: string[] = [];
    const paint = () => host.querySelectorAll("i").forEach((el, i) => {
      const css = getComputedStyle(el).color;
      if (seen[i] === css) return;
      seen[i] = css; ink.fillStyle = css; ink.fillRect(0, 0, 1, 1);
      const [r, g, b] = ink.getImageData(0, 0, 1, 1).data;
      gl.uniform3f(at(`c${i}`), r / 255, g / 255, b / 255);
    });

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const m = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    let raf = 0, last = 0, t = 20, n = 0, visible = true;
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      if (!still) t += dt * (live.current.speed ?? 1);
      if (n++ % 15 === 0) paint();
      m.x += (m.tx - m.x) * 0.08; m.y += (m.ty - m.y) * 0.08;
      if (!still || n % 15 === 1) {
        gl.uniform2f(at("res"), c.width, c.height); gl.uniform2f(at("mouse"), m.x, m.y); gl.uniform1f(at("time"), t); gl.uniform1f(at("dpr"), c.width / host.clientWidth);
        for (const k in live.current) gl.uniform1f(at(k), live.current[k]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      raf = visible ? requestAnimationFrame(frame) : 0;
    };
    const ro = new ResizeObserver(() => {
      const d = Math.min(devicePixelRatio, 1.5);
      c.width = Math.max(1, host.clientWidth * d); c.height = Math.max(1, host.clientHeight * d);
      gl.viewport(0, 0, c.width, c.height); n = 0;
    });
    ro.observe(host);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); });
    io.observe(host);
    const area = host.parentElement!;
    const move = (e: PointerEvent) => { const r = host.getBoundingClientRect(); m.tx = (e.clientX - r.left) / r.width; m.ty = 1 - (e.clientY - r.top) / r.height; };
    area.addEventListener("pointermove", move);
    raf = requestAnimationFrame(frame);
    return () => { visible = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); area.removeEventListener("pointermove", move); gl.getExtension("WEBGL_lose_context")?.loseContext(); c.remove(); };
  }, [frag, colors]);
  return ref;
}
