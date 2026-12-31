"use client";

import Image, { getImageProps } from "next/image";
import { useEffect, useRef, type ReactNode } from "react";
import { clamp01, pinProgress, prefersReducedMotion, smooth, whileVisible } from "@/lib/scroll";

const heading = "font-display text-5xl font-semibold tracking-[-0.03em] md:text-7xl";

/* Promise: words darken one by one, then a door opens onto the technician */
const promise =
  "No shop visit. No handing over your phone and hoping. A technician comes to you, and you see every step.";

export function PromiseText() {
  const section = useRef<HTMLElement>(null);
  const door = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = section.current;
    const frame = door.current;
    if (!el || !frame) return;
    const still = prefersReducedMotion();
    const words = [...el.querySelectorAll<HTMLElement>("[data-word]")];
    const photo = frame.querySelector("img");
    const caption = frame.querySelector<HTMLElement>("[data-door-text]");
    let current = pinProgress(el);
    return whileVisible(el, () => {
      const target = pinProgress(el);
      current = still ? target : current + (target - current) * 0.14;
      const reading = current / 0.5;
      words.forEach((word, i) => {
        const t = smooth(0, 1, (reading * (words.length + 3)) / 2.2 - i / 2.2);
        word.style.opacity = String(0.2 + 0.8 * t);
      });

      const ajar = still ? Number(current > 0.6) : smooth(0.52, 0.68, current);
      const wide = still ? ajar : smooth(0.64, 0.88, current);
      const sides = 50 - 15 * ajar - 35 * wide;
      frame.style.visibility = ajar > 0 ? "visible" : "hidden";
      frame.style.clipPath = `inset(${5 * (1 - wide)}% ${sides}% 0 ${sides}%)`;
      if (photo) photo.style.transform = `scale(${still ? 1 : 1.12 - 0.12 * wide})`;
      if (caption) caption.style.opacity = String(smooth(0.84, 0.93, current));
    });
  }, []);

  const shared = {
    alt: "A technician in an amber shirt arrives at an apartment door with a tool case",
    sizes: "100vw",
  };
  const { props: { srcSet: wideSet } } = getImageProps({
    ...shared, src: "/images/arrival-wide.webp", width: 2016, height: 1344,
  });
  const { props: tall } = getImageProps({
    ...shared, src: "/images/arrival-tall.webp", width: 1296, height: 2304,
  });

  return (
    <section ref={section} className="relative h-[480vh] bg-brand text-black">
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="flex h-full items-center px-6 pt-15 md:px-[6vw]">
          <p className="max-w-6xl font-display text-[clamp(2.25rem,min(9.5vw,7svh),4.5rem)] font-semibold leading-[1.06] tracking-[-0.03em] side:text-[clamp(1.75rem,min(5.4vw,10.5svh),6rem)]">
            {promise.split(" ").map((word, i) => (
              <span key={i} data-word>{word} </span>
            ))}
          </p>
        </div>
        <div ref={door} className="invisible absolute inset-x-0 bottom-0 top-15 text-white">
          <picture>
            <source media="(min-aspect-ratio: 1/1)" srcSet={wideSet} sizes="100vw" />
            <img {...tall} className="h-full w-full origin-top object-cover object-top will-change-transform" />
          </picture>
          <div
            data-door-text
            className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 to-transparent px-6 pb-10 pt-40 opacity-0 md:px-[6vw] md:pb-14"
          >
            <p className="max-w-3xl font-display text-4xl font-semibold leading-[1.02] tracking-[-0.03em] md:text-6xl">
              At your door in 15 Indian cities
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* Devices: one long workbench that moves sideways while the page scrolls */
const devices = [
  { name: "Phones", text: "Screen, battery, charging port, back glass, camera and speaker", photo: "phone", alt: "Phone with a shattered screen lifted open, battery and board visible" },
  { name: "MacBooks", text: "Screen, battery, keyboard, trackpad, charging and logic board", photo: "macbook", alt: "Laptop with its bottom cover removed, showing the fan, board and battery" },
  { name: "iPads", text: "Screen glass, battery and charging", photo: "ipad", alt: "Tablet with cracked glass and an amber suction tool attached" },
  { name: "Apple Watch", text: "Screen glass, battery and charging", photo: "watch", alt: "Smartwatch with its screen lifted open beside a pair of tweezers" },
  { name: "AirPods", text: "Sound and charging", photo: "earbuds", alt: "White wireless earbuds, their open case and a cleaning brush" },
  { name: "Android tablets", text: "Samsung, Lenovo and OnePlus", photo: "tablet", alt: "Tablet with its back removed, showing two battery cells" },
];

export function Devices() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = section.current;
    const row = track.current;
    if (!el || !row) return;
    const still = prefersReducedMotion();
    let x = 0;
    return whileVisible(el, () => {
      const target =
        -pinProgress(el) * Math.max(0, row.scrollWidth - document.documentElement.clientWidth);
      x = still ? target : x + (target - x) * 0.12;
      row.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
    });
  }, []);

  return (
    <section ref={section} id="services" className="relative h-[420vh] bg-panel">
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden pt-15">
        <h2 className="px-6 py-[3.5svh] font-display text-[clamp(2.25rem,min(10vw,9svh),4.5rem)] font-semibold leading-none tracking-[-0.03em] md:px-[6vw]">
          What we repair
        </h2>
        <ul ref={track} className="flex min-h-0 w-max flex-1 will-change-transform">
          {devices.map((d) => (
            <li key={d.name} className="flex w-[82vw] flex-col sm:w-[52vw] side:w-[max(34vw,20rem)]">
              <div className="relative min-h-0 flex-1">
                <Image
                  src={`/images/${d.photo}.webp`}
                  alt={d.alt}
                  fill
                  sizes="(min-aspect-ratio: 11/10) 34vw, (min-width: 640px) 52vw, 82vw"
                  className="object-cover dark:brightness-[0.82]"
                />
              </div>
              <div className="h-40 px-6 pt-5 md:px-[3vw] [@media(max-height:500px)]:h-28 [@media(max-height:500px)]:pt-2">
                <h3 className="font-display text-3xl font-semibold tracking-[-0.03em] md:text-4xl">{d.name}</h3>
                <p className="mt-2 max-w-sm text-muted md:text-lg [@media(max-height:500px)]:mt-0 [@media(max-height:500px)]:text-sm">{d.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* Steps: panels stack on top of each other */
const steps = [
  { title: "Visit and check", text: "The technician comes to you and finds the fault.", color: "bg-panel text-fg", photo: "inspect", alt: "Technician holding a cracked phone up to the window light", focus: "object-[60%_50%]" },
  { title: "Agree and repair", text: "You say yes first. The repair happens in front of you.", color: "bg-brand text-black", photo: "fix", alt: "Hands repairing an opened phone on a mat at a dining table", focus: "object-[45%_70%]" },
  { title: "Test and pay", text: "Try the device yourself. Pay when it works.", color: "bg-fg text-page", photo: "test", alt: "Woman on a sofa trying out her phone", focus: "object-[55%_30%]" },
];

export function Steps() {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = section.current;
    if (!el || prefersReducedMotion()) return;
    const panels = [...el.querySelectorAll<HTMLElement>("[data-step]")];
    return whileVisible(el, () => {
      panels.forEach((panel, i) => {
        const box = panel.getBoundingClientRect();
        // The photo settles into its frame as the panel arrives
        const arrive = clamp01((window.innerHeight - box.top) / window.innerHeight);
        const photo = panel.querySelector("img");
        if (photo) photo.style.transform = `scale(${1.25 - 0.25 * arrive})`;

        const next = panels[i + 1];
        if (!next) return;
        const gap = next.getBoundingClientRect().top - box.top;
        const covered = 1 - clamp01((gap - 32) / (panel.offsetHeight - 32));
        panel.style.scale = String(1 - covered * 0.06);
      });
    });
  }, []);

  return (
    <section ref={section} className="bg-page pb-24 pt-32 text-fg">
      <h2 className={`${heading} px-6 pb-14 leading-none md:px-[6vw]`}>Three steps, one visit</h2>
      <ol>
        {steps.map((s, i) => (
          <li
            key={s.title}
            data-step
            style={{ top: `${72 + i * 24}px` }}
            className={`sticky flex h-[calc(100svh-9rem)] min-h-96 origin-top flex-col overflow-hidden rounded-t-[2rem] not-last:mb-[35svh] side:flex-row ${s.color}`}
          >
            <div className="flex gap-5 px-6 pb-7 pt-6 md:px-[6vw] side:flex-col side:gap-[5svh] side:w-[42%] side:py-[6svh] side:pl-[6vw] side:pr-[3vw]">
              <span aria-hidden="true" className="font-display text-6xl font-semibold leading-none side:text-[clamp(4rem,22svh,11rem)]">{i + 1}</span>
              <div>
                <h3 className="font-display text-4xl font-semibold leading-none tracking-[-0.03em] side:text-[clamp(2rem,4.2vw,4.5rem)]">{s.title}</h3>
                <p className="mt-4 text-lg md:text-xl">{s.text}</p>
              </div>
            </div>
            <div className="relative min-h-0 flex-1 overflow-hidden">
              <Image
                src={`/images/${s.photo}.webp`}
                alt={s.alt}
                fill
                sizes="(min-aspect-ratio: 11/10) 58vw, 130vw"
                className={`object-cover ${s.focus}`}
              />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* Content rises gently into view once */
export function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || prefersReducedMotion()) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.classList.add("reveal-hidden");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.classList.remove("reveal-hidden");
        observer.disconnect();
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      el.classList.remove("reveal-hidden");
    };
  }, []);

  return <div ref={box} className={`reveal ${className}`}>{children}</div>;
}
