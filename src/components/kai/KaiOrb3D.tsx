import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * KAI working orb: a soft, glassy blue bubble drawn with a three.js shader. Inside, slow currents of sky, cyan,
 * periwinkle and a hint of mint drift under a pale glass body with a bright rim, a top-left highlight and a blue halo.
 * `progress` (0 to 100) makes the colour richer and the halo stronger; `done` calms the motion into a slow breath.
 * three.js is imported only when the orb mounts. Falls back to `fallback` when WebGL is unavailable; reduced motion
 * draws one still frame.
 */
const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform float uProgress;
uniform float uDone;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float t = uTime * mix(1.0, 0.35, uDone);
  float R = 0.6 + 0.015 * sin(uTime * 2.2) + 0.02 * uDone * sin(uTime * 3.0);
  float r = length(p);

  vec3 deep  = vec3(0.17, 0.36, 0.88);
  vec3 sky   = vec3(0.38, 0.68, 1.00);
  vec3 cyan  = vec3(0.56, 0.89, 0.99);
  vec3 peri  = vec3(0.60, 0.62, 1.00);
  vec3 mint  = vec3(0.68, 0.95, 0.93);
  vec3 white = vec3(0.94, 0.97, 1.00);

  // Halo: a soft blue glow that leans to the lower-left, like light caught in glass
  vec2 hp = (p - vec2(-0.07, -0.04)) * vec2(0.92, 1.0);
  float halo = smoothstep(R + 0.4, R - 0.06, length(hp));
  float haloA = pow(halo, 2.0) * (0.42 + 0.3 * uProgress);
  vec4 glow = vec4(mix(sky, deep, 0.35) * haloA, haloA);

  vec4 col = vec4(0.0);
  if (r < R) {
    float d = r / R;
    float z = sqrt(max(0.0, 1.0 - d * d));
    float fres = pow(1.0 - z, 1.6);
    float ang = atan(p.y, p.x);

    // Currents: two layers of flowing noise bent by the sphere, drawn as soft ribbons of colour
    vec2 q = p / (0.55 + 0.45 * z) * 1.25;
    float n1 = fbm(q * 1.1 + vec2(t * 0.20, -t * 0.15));
    float n2 = fbm(q * 1.6 + vec2(-t * 0.17, t * 0.19) + n1 * 1.6);
    float ribbonA = smoothstep(0.42, 0.62, n2) * smoothstep(0.82, 0.62, n2);
    float ribbonB = smoothstep(0.5, 0.75, n1);
    vec3 currents = mix(cyan, sky, ribbonB);
    currents = mix(currents, peri, ribbonA * 0.8);
    currents = mix(currents, mint, smoothstep(0.6, 0.85, fbm(q * 0.7 - t * 0.1)) * 0.45);

    // Iridescent rim: hue drifts around the edge (periwinkle → sky → cyan → mint)
    float h = 0.5 + 0.5 * sin(ang * 1.0 + t * 0.6);
    float h2 = 0.5 + 0.5 * sin(ang * 2.0 - t * 0.4 + 1.3);
    vec3 rimHue = mix(mix(peri, sky, h), mix(cyan, mint, h), h2 * 0.6);

    // Body: near-white glass in the middle; currents show through more towards the edge and with progress
    float show = 0.18 + 0.45 * smoothstep(0.15, 0.95, d) + 0.2 * uProgress;
    vec3 body = mix(white, currents, show * (0.55 + 0.45 * max(ribbonA, ribbonB)));
    body = mix(body, rimHue, smoothstep(0.7, 1.0, d) * 0.95);

    // Curved bands inside the glass (like light folding through a bubble): two soft arcs that drift slowly
    vec2 c1 = vec2(0.42 + 0.06 * sin(t * 0.5), -0.38 + 0.05 * cos(t * 0.4));
    float arc1 = smoothstep(0.16, 0.0, abs(length(p - c1) - 0.62)) * smoothstep(1.0, 0.55, d);
    vec2 c2 = vec2(-0.5 + 0.05 * cos(t * 0.45), 0.46 + 0.05 * sin(t * 0.55));
    float arc2 = smoothstep(0.13, 0.0, abs(length(p - c2) - 0.7)) * smoothstep(1.0, 0.6, d);
    body = mix(body, mix(mint, cyan, 0.4), arc1 * 0.6);
    body = mix(body, mix(peri, sky, 0.3), arc2 * 0.55);
    body = mix(body, mix(cyan, sky, 0.5), smoothstep(0.55, 0.2, length(p - vec2(-0.25, -0.18))) * 0.35);

    // Soft highlight top-left, a faint inner rim light and a slightly deeper lower-left edge
    body = mix(body, vec3(1.0), smoothstep(0.5, 0.0, length(p - vec2(-0.16, 0.2))) * 0.55);
    body = mix(body, deep, smoothstep(0.88, 1.0, d) * smoothstep(0.2, -0.6, p.x + p.y) * 0.35);

    float edge = smoothstep(1.0, 0.965, d);
    float alpha = clamp(0.62 + 0.38 * fres, 0.0, 1.0) * edge;
    col = vec4(body * alpha, alpha);
  }
  gl_FragColor = col + glow * (1.0 - col.a);
}
`;

export function KaiOrb3D({ size = 48, progress = 0, done = false, fallback, className }: { size?: number; progress?: number; done?: boolean; fallback: ReactNode; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const prog = useRef(progress);
  const doneRef = useRef(done);
  prog.current = progress;
  doneRef.current = done;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let cleanup = () => {};
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    import('three')
      .then((THREE) => {
        if (cancelled || !host.current) return;
        let renderer: InstanceType<typeof THREE.WebGLRenderer>;
        try {
          renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true });
        } catch {
          setFailed(true);
          return;
        }
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
        renderer.setSize(size, size);
        renderer.setClearColor(0x000000, 0);
        renderer.domElement.style.display = 'block';
        host.current.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        const uniforms = { uTime: { value: 0 }, uProgress: { value: 0 }, uDone: { value: 0 } };
        const material = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, transparent: true, premultipliedAlpha: true, depthWrite: false, depthTest: false });
        const geometry = new THREE.PlaneGeometry(2, 2);
        scene.add(new THREE.Mesh(geometry, material));

        const start = performance.now();
        let raf = 0;
        let shownProgress = Math.max(0, Math.min(1, prog.current / 100));
        let shownDone = doneRef.current ? 1 : 0;
        const frame = (now: number) => {
          // Ease towards the target so progress jumps and the done state blend smoothly
          shownProgress += (Math.max(0, Math.min(1, prog.current / 100)) - shownProgress) * 0.08;
          shownDone += ((doneRef.current ? 1 : 0) - shownDone) * 0.05;
          uniforms.uTime.value = (now - start) / 1000;
          uniforms.uProgress.value = shownProgress;
          uniforms.uDone.value = shownDone;
          renderer.render(scene, camera);
          if (!reduce) raf = requestAnimationFrame(frame);
        };
        frame(performance.now());

        cleanup = () => {
          cancelAnimationFrame(raf);
          geometry.dispose();
          material.dispose();
          renderer.dispose();
          renderer.domElement.remove();
        };
      })
      .catch(() => setFailed(true));

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [size]);

  if (failed) return <>{fallback}</>;
  return <div ref={host} className={className} style={{ width: size, height: size, flexShrink: 0 }} aria-hidden="true" />;
}
