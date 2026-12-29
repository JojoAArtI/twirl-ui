"use client";
import { useEffect, useRef } from "react";

export type VoiceOrbProps = {
  /** What the agent is doing. The surface moves differently for each. */
  state?: "idle" | "listening" | "thinking" | "speaking";
  /** Live loudness, 0-1. Feed it from an AnalyserNode. Left out, the orb makes up its own. */
  level?: number;
  /** Diameter in px. */
  size?: number;
  colors?: [string, string, string];
  className?: string;
};

const FRAG = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*res)/min(res.x,res.y)*2.;
  float a=atan(p.y,p.x),t=time;
  vec2 dir=vec2(cos(a),sin(a));
  float wob=(noise(dir*2.2+t*.9)-.5)*(.1+energy*.24)+(noise(dir*5.+t*1.8)-.5)*energy*.07;
  float R=.68+wob+energy*.06,r=length(p),d=R-r,aa=fwidth(r)*1.5;
  float sp=spin*t*1.6;vec2 q=mat2(cos(sp),-sin(sp),sin(sp),cos(sp))*p;
  float z=sqrt(max(0.,1.-r*r/(R*R)));
  float n=fbm(q*1.5/(.55+z*.6)+vec2(t*.35,-t*.25)+fbm(q*2.+t*.3)*1.6);
  vec3 col=mix(c0,c1,smoothstep(.32,.62,n));
  col=mix(col,c2,smoothstep(.58,.78,n+(1.-z)*.18));
  col+=pow(max(0.,1.-length(p-vec2(-.24,.3))*1.7),3.)*.55;
  col*=.72+.34*z;
  float alpha=smoothstep(0.,aa,d);
  float halo=exp(-max(-d,0.)*7.)*(.1+energy*.45)*(1.-alpha)*smoothstep(1.,.8,r);
  o=vec4(mix(c0,col,alpha)*(alpha+halo),alpha+halo);
}`;

const ENERGY = { idle: 0.08, listening: 0.4, thinking: 0.2, speaking: 0.75 };

export function VoiceOrb({ state = "listening", level, size = 260, colors = ["var(--twirl-accent,#ff5a1f)", "var(--twirl-accent-2,#2440ff)", "var(--twirl-paper,#f6f6f6)"], className = "" }: VoiceOrbProps) {
  const energy = useRef(0.1), spin = useRef(0);
  const want = useRef({ state, level });
  want.current = { state, level };
  const ref = useShader(FRAG, 3, () => {
    const { state, level } = want.current, s = performance.now() / 1000;
    // Without a real signal, speech is faked with a few beating sines.
    const beat = state === "speaking" || state === "listening" ? 0.55 + 0.45 * Math.sin(s * 7.3) * Math.sin(s * 3.1 + 1) : 1;
    energy.current += ((level ?? ENERGY[state] * beat) - energy.current) * 0.12;
    spin.current += ((state === "thinking" ? 1 : 0.12) - spin.current) * 0.05;
    return { energy: energy.current, spin: spin.current };
  });
  return (
    <div role="img" aria-label={`Voice assistant, ${state}`} className={`relative max-w-full ${className}`} style={{ width: size, aspectRatio: "1" }}>
      <div ref={ref} className="absolute inset-0">{colors.map((color, i) => <i key={i} hidden style={{ color }} />)}</div>
    </div>
  );
}

/**
 * Draws a fragment shader over the whole element. Colors arrive as c0, c1…, the pointer as mouse (0-1, y up).
 * Pauses off screen, follows theme changes, and holds a still frame for reduced motion.
 */
function useShader(frag: string, colors: number, uniforms: () => Record<string, number>) {
  const ref = useRef<HTMLDivElement>(null);
  const live = useRef(uniforms);
  live.current = uniforms;
  useEffect(() => {
    const host = ref.current!, c = document.createElement("canvas"), gl = c.getContext("webgl2");
    if (!gl) return; // the background color stays as the fallback
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    host.append(c);
    const p = gl.createProgram()!;
    const head = `#version 300 es\nprecision highp float;out vec4 o;uniform vec2 res,mouse;uniform float time,dpr;${Array.from({ length: colors }, (_, i) => `uniform vec3 c${i};`).join("")}${Object.keys(live.current()).map((k) => `uniform float ${k};`).join("")}`;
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
      if (!still) t += dt;
      if (n++ % 15 === 0) paint();
      m.x += (m.tx - m.x) * 0.08; m.y += (m.ty - m.y) * 0.08;
      if (!still || n % 15 === 1) {
        gl.uniform2f(at("res"), c.width, c.height); gl.uniform2f(at("mouse"), m.x, m.y); gl.uniform1f(at("time"), t); gl.uniform1f(at("dpr"), c.width / host.clientWidth);
        for (const [k, v] of Object.entries(live.current())) gl.uniform1f(at(k), v);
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
