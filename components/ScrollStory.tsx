"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { cutout, images, masks, waLink } from "@/lib/brand";

// from/to are scroll positions between 0 and 1
const captions = [
  { from: -1, to: 0.16, title: "Your phone, fixed at your door.", text: "Doorstep repair in 15 Indian cities. No advance payment.", cta: true },
  { from: 0.2, to: 0.38, title: "We open it in front of you.", text: "Watch every step at your home or office." },
  { from: 0.42, to: 0.6, title: "Every part, checked.", text: "Screen, battery, charging port, camera, speaker and back glass." },
  { from: 0.64, to: 0.8, title: "You agree first. Then we repair.", text: "Common phone repairs take 15 to 60 minutes." },
  { from: 0.84, to: 2, title: "Test it. Then pay.", text: "Check the phone yourself before you pay.", cta: true },
];

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = `
  uniform sampler2D uA;
  uniform sampler2D uB;
  uniform sampler2D uC;
  uniform sampler2D uMasks; // phone shape of each image: r, g, b
  uniform vec2 uView;
  uniform float uImageAspect;
  uniform float uOpen;
  uniform float uFix;
  uniform float uZoom;
  uniform float uSpan;
  uniform vec2 uMouse;
  varying vec2 vUv;

  // Fits the image inside the canvas so the phone is never cropped:
  // against the right edge beside the text, or phone centered when stacked above it.
  // Anything outside the image reads its black border.
  vec2 fitUv(vec2 uv) {
    float width = min(uView.x / uSpan, uView.y * uImageAspect);
    vec2 size = vec2(width, width / uImageAspect);
    float left = uSpan < 1.0 ? uView.x * 0.5 - 0.69 * size.x : uView.x - size.x;
    vec2 origin = vec2(left, (uView.y - size.y) * 0.5);
    vec2 p = (uv * uView - origin) / size;
    vec2 center = vec2(0.69, 0.5); // middle of the phone in the images
    return (p - center) / uZoom + center + uMouse;
  }

  float sweep(vec2 uv, float t) {
    float line = uv.x * 0.85 + uv.y * 0.15;
    float edge = mix(-0.2, 1.2, t);
    return 1.0 - smoothstep(edge - 0.12, edge + 0.12, line);
  }

  void main() {
    vec2 uv = fitUv(vUv);
    float m1 = sweep(uv, uOpen);
    float m2 = sweep(uv, uFix);

    vec3 shape = texture2D(uMasks, uv).rgb;
    vec4 color = mix(
      vec4(texture2D(uA, uv).rgb * shape.r, shape.r),
      vec4(texture2D(uB, uv).rgb * shape.g, shape.g),
      m1
    );
    color = mix(color, vec4(texture2D(uC, uv).rgb * shape.b, shape.b), m2);

    // red light that follows the sweep and only catches the phone
    float band = 4.0 * m1 * (1.0 - m1) + 4.0 * m2 * (1.0 - m2);
    float light = dot(color.rgb, vec3(0.299, 0.587, 0.114));
    color.rgb = min(color.rgb + vec3(1.0, 0.13, 0.145) * band * light * 0.9, vec3(color.a));

    gl_FragColor = color; // premultiplied, so the page background shows around the phone
  }
`;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (a: number, b: number, n: number) => {
  const t = clamp01((n - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export default function ScrollStory() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const captionRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const el = section.current;
    const cv = canvas.current;
    if (!el || !cv) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let alive = true;
    let frame = 0;
    let visible = true;
    let current = -1;
    let last = 0;
    let mouseX = 0;
    let mouseY = 0;
    let textures: THREE.Texture[] = [];
    let renderer: THREE.WebGLRenderer | null = null;
    let ready = false;

    const uniforms = {
      uA: { value: null as THREE.Texture | null },
      uB: { value: null as THREE.Texture | null },
      uC: { value: null as THREE.Texture | null },
      uMasks: { value: null as THREE.Texture | null },
      uView: { value: new THREE.Vector2(1, 1) },
      uImageAspect: { value: 16 / 9 },
      uOpen: { value: 0 },
      uFix: { value: 0 },
      uZoom: { value: 1 },
      uSpan: { value: 1 },
      uMouse: { value: new THREE.Vector2() },
    };

    const scene = new THREE.Scene();
    const camera = new THREE.Camera();
    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
    });
    const plane = new THREE.Mesh(geometry, material);
    plane.frustumCulled = false;
    scene.add(plane);

    try {
      renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    } catch {
      renderer = null; // captions still work, and the first image stays visible
    }

    const resize = () => {
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (!w || !h) return;
      renderer?.setSize(w, h, false);
      uniforms.uView.value.set(w, h);
      // share of the image width to fit: small screens skip the empty left side
      uniforms.uSpan.value = window.innerWidth < 1280 ? 0.62 : 1;
    };

    const progress = () => {
      const distance = el.offsetHeight - window.innerHeight;
      return clamp01(-el.getBoundingClientRect().top / Math.max(1, distance));
    };

    const render = (now: number) => {
      const target = progress();
      // same speed on 60 Hz and 120 Hz screens
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const ease = (speed: number) => 1 - Math.exp(-speed * dt);
      current = reduced || current < 0 ? target : current + (target - current) * ease(12);
      const p = current;

      if (bar.current) bar.current.style.transform = `scaleX(${p})`;

      captionRefs.current.forEach((node, i) => {
        if (!node) return;
        const c = captions[i];
        const enter = smooth(c.from, c.from + 0.04, p);
        const leave = 1 - smooth(c.to - 0.04, c.to, p);
        const show = Math.min(enter, leave);
        node.style.opacity = String(show);
        node.style.visibility = show > 0.02 ? "visible" : "hidden";
        node.style.transform = reduced
          ? "none"
          : `translateY(${(1 - enter) * 32 - (1 - leave) * 32}px)`;
      });

      if (renderer && ready) {
        uniforms.uOpen.value = smooth(0.16, 0.36, p);
        uniforms.uFix.value = smooth(0.62, 0.82, p);
        uniforms.uZoom.value = reduced
          ? 1
          : 1 + 0.05 * smooth(0.3, 0.5, p) * (1 - smooth(0.6, 0.8, p));
        uniforms.uMouse.value.x += (mouseX - uniforms.uMouse.value.x) * ease(3);
        uniforms.uMouse.value.y += (mouseY - uniforms.uMouse.value.y) * ease(3);
        renderer.render(scene, camera);
      }

      if (visible) frame = requestAnimationFrame(render);
    };

    const onPointer = (e: PointerEvent) => {
      if (reduced || e.pointerType !== "mouse") return;
      mouseX = (e.clientX / window.innerWidth - 0.5) * 0.012;
      mouseY = -(e.clientY / window.innerHeight - 0.5) * 0.012;
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible) frame = requestAnimationFrame(render);
    });

    if (renderer) {
      const loader = new THREE.TextureLoader();
      Promise.all([...images, masks].map((src) => loader.loadAsync(src)))
        .then((loaded) => {
          if (!alive) {
            loaded.forEach((t) => t.dispose());
            return;
          }
          textures = loaded;
          textures.forEach((t) => {
            t.minFilter = THREE.LinearFilter;
            t.generateMipmaps = false;
          });
          uniforms.uA.value = textures[0];
          uniforms.uB.value = textures[1];
          uniforms.uC.value = textures[2];
          uniforms.uMasks.value = textures[3];
          const img = textures[0].image as HTMLImageElement;
          uniforms.uImageAspect.value = img.width / img.height;
          ready = true;
          cv.style.opacity = "1";
          if (cv.parentElement) cv.parentElement.style.backgroundImage = "none";
        })
        .catch(() => console.error("Check the images in public/phone"));
    }

    resize();
    observer.observe(el);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointer);

    return () => {
      alive = false;
      visible = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      textures.forEach((t) => t.dispose());
      geometry.dispose();
      material.dispose();
      renderer?.dispose();
    };
  }, []);

  return (
    <section ref={section} className="relative h-[500vh]">
      <div className="sticky top-0 h-svh overflow-hidden">
        <div
          className="absolute inset-x-0 top-14 h-[52%] bg-[length:min(92.4svh,161.3vw)_auto] bg-[position:calc(50vw-0.69*min(92.4svh,161.3vw))_center] bg-no-repeat xl:bottom-0 xl:h-auto xl:bg-contain xl:bg-right"
          style={{ backgroundImage: `url(${cutout})` }}
        >
          <canvas
            ref={canvas}
            role="img"
            aria-label="A cracked phone opens into layers and closes again fully repaired"
            className="h-full w-full opacity-0"
          />
        </div>

        {captions.map((c, i) => {
          const Heading = i === 0 ? "h1" : "h2";
          return (
            <div
              key={c.title}
              ref={(node) => {
                captionRefs.current[i] = node;
              }}
              className="absolute inset-x-6 bottom-10 md:inset-x-10 xl:bottom-0 xl:left-[max(2.5rem,calc(50%-42.5rem))] xl:right-auto xl:top-14 xl:flex xl:w-[min(38vw,36rem)] xl:flex-col xl:justify-center"
              style={i === 0 ? undefined : { opacity: 0, visibility: "hidden" }}
            >
              <Heading className="font-display text-balance text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl xl:text-7xl">
                {c.title}
              </Heading>
              <p className="mt-4 max-w-md text-lg text-muted md:text-xl">{c.text}</p>
              {c.cta && (
                <div className="mt-7 flex flex-wrap gap-3">
                  <a href="#book" className="btn btn-primary">
                    Book a repair
                  </a>
                  <a
                    href={waLink("Hi Buzzmeeh, I need a repair.")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline"
                  >
                    WhatsApp us
                  </a>
                </div>
              )}
            </div>
          );
        })}

        <div ref={bar} className="absolute inset-x-0 bottom-0 h-[3px] origin-left scale-x-0 bg-brand" />
      </div>
    </section>
  );
}
