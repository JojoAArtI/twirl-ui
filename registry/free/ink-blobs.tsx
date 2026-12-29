"use client";
import { useEffect, useRef, type ReactNode } from "react";

export type InkBlobsProps = {
  background?: string;
  /** Three blob colors. They mix where blobs merge. */
  colors?: [string, string, string];
  /** Number of blobs, up to 14. */
  count?: number;
  /** Blob size. */
  size?: number;
  speed?: number;
  /** One blob sticks to the pointer. */
  follow?: boolean;
  children?: ReactNode;
  className?: string;
};

const FRAG = `
vec3 h3(float n){return fract(sin(vec3(n,n+1.7,n+3.1)*vec3(43.17,97.31,61.73))*4375.85);}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*res)/res.y;float asp=res.x/res.y,sum=0.,w=0.;vec3 mixc=vec3(0.);
  for(int i=0;i<15;i++){
    float fi=float(i);if(fi>count+follow-.5)break;
    vec3 h=h3(fi+1.);
    vec2 c=vec2(sin(time*(.12+h.x*.22)+h.y*6.28)*asp*.44,cos(time*(.1+h.z*.24)+h.x*6.28)*.42);
    float r=size*(.09+h.z*.1);
    if(follow>.5&&fi<.5){c=(mouse-.5)*vec2(asp,1.);r=size*.16;}
    float f=r*r/max(dot(p-c,p-c),1e-5);
    float k=mod(fi,3.);
    vec3 tint=k<.5?c1:k<1.5?c2:c3;
    sum+=f;mixc+=tint*f*f;w+=f*f;
  }
  vec3 tone=mixc/max(w,1e-5);
  float aa=fwidth(sum);
  o=vec4(mix(c0,tone,smoothstep(1.-aa,1.+aa,sum)),1.);
}`;

export function InkBlobs({ background = "var(--twirl-bg,#f6f6f6)", colors = ["var(--twirl-accent,#ff5a1f)", "var(--twirl-accent-2,#2440ff)", "var(--twirl-fg,#1a1a1a)"], count = 9, size = 1, speed = 1, follow = true, children, className = "" }: InkBlobsProps) {
  const ref = useShader(FRAG, 4, { count, size, speed, follow: follow ? 1 : 0 });
  return (
    <section className={`relative isolate h-[480px] w-full overflow-hidden ${className}`} style={{ background }}>
      <div ref={ref} aria-hidden className="absolute inset-0 -z-10">{[background, ...colors].map((color, i) => <i key={i} hidden style={{ color }} />)}</div>
      <div className="grid h-full place-items-center px-6">{children}</div>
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
