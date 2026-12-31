"use client";

import { useEffect, useRef } from "react";
import { waLink } from "@/lib/brand";
import { mix, pinProgress, prefersReducedMotion, SIDE_LAYOUT, smooth, whileVisible } from "@/lib/scroll";

const PARTS = ["Screen", "Battery", "Charging port", "Camera"];

type Caption = {
  from: number;
  to: number;
  text: string;
  title?: string;
  parts?: boolean;
  cta?: boolean;
};

// from/to are scroll positions between 0 and 1
const captions: Caption[] = [
  { from: -1, to: 0.11, title: "Cracked today. Fixed at your door.", text: "Phones, MacBooks, iPads and more. No advance payment.", cta: true },
  { from: 0.12, to: 0.325, title: "We open it in front of you.", text: "At your home or office, while you watch." },
  { from: 0.33, to: 0.57, parts: true, text: "We check the part that failed and tell you what it needs." },
  { from: 0.59, to: 0.735, title: "You agree. Then we repair.", text: "Nothing is replaced until you say yes." },
  { from: 0.74, to: 0.875, title: "Back together in 15 to 60 minutes.", text: "That covers most common phone repairs." },
  { from: 0.88, to: 3, title: "Test it. Then pay.", text: "Check everything yourself first.", cta: true },
];

/* All numbers below are pixels in the original 2304 x 1296 photos.
   The layers were cut from public/phone/2-opened.png.
   "stack" is how far a layer moves sideways to sit inside the closed phone.
   "part" is the item in PARTS it belongs to. Listed back to front. */
const layers = [
  { name: "back", x: 2055, y: 165, w: 189, h: 900, stack: -548, part: -1 },
  { name: "frame", x: 1838, y: 140, w: 212, h: 940, stack: -312, part: -1 },
  { name: "port", x: 1712, y: 490, w: 120, h: 545, stack: -175, part: 2 },
  { name: "camera", x: 1712, y: 190, w: 120, h: 300, stack: -175, part: 3 },
  { name: "board", x: 1545, y: 170, w: 140, h: 885, stack: -18, part: -1 },
  { name: "battery", x: 1360, y: 155, w: 175, h: 920, stack: 152, part: 1 },
  { name: "display", x: 1181, y: 140, w: 177, h: 945, stack: 330, part: 0 },
  { name: "glass", x: 925, y: 110, w: 253, h: 1000, stack: 543, part: 0 },
];
const GLASS_STACK = 543;
const PHONE = { x: 1340, y: 30, w: 550, h: 1230 };
const MIDDLE = 1597; // center line of the closed phone
// How much the full phone narrows and shortens to match the opened glass
const NARROW = 0.522;
const SHORT = 0.826;
// What the view frames: center x, center y, width, height
const CLOSED_VIEW = [1613, 645, 507, 1190];
const OPEN_VIEW = [1585, 610, 1325, 1000];
const PART_X = [1140, 1447, 1772, 1772];

export default function PhoneStory() {
  const section = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const cracked = useRef<HTMLImageElement>(null);
  const repaired = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const el = section.current;
    const view = pin.current;
    const st = stage.current;
    const inner = group.current;
    const before = cracked.current;
    const after = repaired.current;
    if (!el || !view || !st || !inner || !before || !after) return;

    const still = prefersReducedMotion();
    // With reduced motion, states switch instead of moving
    const ramp = (a: number, b: number, n: number) =>
      still ? Number(n >= (a + b) / 2) : smooth(a, b, n);
    const sideLayout = window.matchMedia(SIDE_LAYOUT);

    const boxes = [...el.querySelectorAll<HTMLElement>("[data-caption]")].map((box) => ({
      box,
      words: [...box.querySelectorAll<HTMLElement>("[data-word]")],
      rest: [...box.querySelectorAll<HTMLElement>("[data-rest]")],
    }));
    const partNames = [...el.querySelectorAll<HTMLElement>("[data-part]")];
    const nodes = [...inner.querySelectorAll<HTMLElement>("[data-layer]")];
    const lit = layers.map(() => 1);

    let current = pinProgress(el);
    let last = 0;
    let mouseX = 0;
    let mouseY = 0;
    let easedX = 0;
    let easedY = 0;
    let focusX = OPEN_VIEW[0];
    let focusZoom = 1;

    const onPointer = (e: PointerEvent) => {
      if (still || e.pointerType !== "mouse") return;
      mouseX = e.clientX / window.innerWidth - 0.5;
      mouseY = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("pointermove", onPointer);

    const stop = whileVisible(el, (time) => {
      // Same speed on 60 Hz and 120 Hz screens
      const dt = Math.min((time - last) / 1000, 0.1);
      last = time;
      const ease = (speed: number) => (still ? 1 : 1 - Math.exp(-speed * dt));

      current += (pinProgress(el) - current) * ease(9);
      const p = current;
      easedX += (mouseX - easedX) * ease(4);
      easedY += (mouseY - easedY) * ease(4);

      const active = p < 0.34 || p >= 0.57 ? -1 : Math.min(3, Math.floor((p - 0.34) / 0.0575));

      /* Captions */
      boxes.forEach(({ box, words, rest }, i) => {
        const { from, to } = captions[i];
        const leaving = 1 - smooth(to - 0.03, to, p);
        const show = p >= from && leaving > 0.01;
        box.style.visibility = show ? "visible" : "hidden";
        if (!show) return;
        box.style.opacity = String(leaving);
        const enter = (p - from) / 0.045;
        words.forEach((word, n) => {
          const t = still ? 1 : smooth(0, 1, enter * 1.6 - n * 0.14);
          word.style.opacity = String(t);
          word.style.transform = still
            ? "none"
            : `translateY(${(1 - t) * 0.7 - (1 - leaving) * 0.5}em)`;
        });
        rest.forEach((node) => {
          node.style.opacity = String(still ? 1 : smooth(0.4, 1.1, enter));
        });
      });
      partNames.forEach((node, i) => {
        node.style.color = i === active ? "var(--fg)" : "var(--dim)";
      });

      /* Phone: turn, open, swap the glass, close, turn back */
      const turned = ramp(0.09, 0.17, p) * (1 - ramp(0.83, 0.92, p));
      const opened = ramp(0.17, 0.32, p) * (1 - ramp(0.73, 0.84, p));
      const oldOut = ramp(0.58, 0.66, p);
      const newIn = ramp(0.62, 0.71, p);

      const sx = mix(1, NARROW, turned);
      const sy = mix(1, SHORT, turned);
      const fullPhone = (x: number, y: number) =>
        `translate3d(${x}px, ${y - 35 * turned}px, 0) scale(${sx}, ${sy})`;

      before.style.transform = fullPhone(0, 0);
      before.style.opacity = String(1 - ramp(0.15, 0.18, p));
      after.style.transform = fullPhone(-GLASS_STACK * opened, (1 - newIn) * 420);
      after.style.opacity = String(newIn);

      inner.style.visibility = p > 0.12 && p < 0.88 ? "visible" : "hidden";
      inner.style.opacity = String(1 - ramp(0.84, 0.87, p));
      inner.style.transform =
        `translate3d(0, ${35 * (1 - turned)}px, 0) scale(${sx / NARROW}, ${sy / SHORT})`;

      nodes.forEach((node, i) => {
        const { name, stack, part } = layers[i];
        const target = active < 0 || part === active ? 1 : 0.22;
        lit[i] += (target - lit[i]) * ease(8);
        let x = stack * (1 - opened);
        let y = 0;
        let turn = 0;
        let opacity = lit[i];
        if (name === "glass") {
          x -= oldOut * 90;
          y = -oldOut * 520;
          turn = -oldOut * 14;
          opacity *= 1 - oldOut;
        }
        node.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${turn}deg)`;
        node.style.opacity = String(opacity);
      });

      /* Camera: beside the text on wide screens, above it on tall ones */
      const width = view.clientWidth;
      const height = view.clientHeight;
      const side = sideLayout.matches;
      const area = side
        ? { x: width * 0.49, y: 84, w: width * 0.47, h: height - 124 }
        : { x: 16, y: 76, w: width - 32, h: height * 0.5 - 76 };

      // Small screens move in on the part being checked
      const close = !side && active >= 0;
      focusX += ((close ? mix(OPEN_VIEW[0], PART_X[active], 0.75) : OPEN_VIEW[0]) - focusX) * ease(5);
      focusZoom += ((close ? 1.3 : 1) - focusZoom) * ease(5);

      const fit = ([, , w, h]: number[]) => Math.min(area.w / w, area.h / h);
      const scale = mix(fit(CLOSED_VIEW), fit(OPEN_VIEW) * focusZoom, opened);
      const cx = mix(CLOSED_VIEW[0], focusX, opened);
      const cy = mix(CLOSED_VIEW[1], OPEN_VIEW[1], opened);
      const x = area.x + area.w / 2 - cx * scale + easedX * 14;
      const y = area.y + area.h / 2 - cy * scale + easedY * 10;
      st.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
      st.style.opacity = "1";
    });

    return () => {
      stop();
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  const fullPhone = {
    left: PHONE.x,
    top: PHONE.y,
    width: PHONE.w,
    height: PHONE.h,
    transformOrigin: `${MIDDLE - PHONE.x}px ${645 - PHONE.y}px`,
  };

  return (
    <section ref={section} className="relative h-[800vh] bg-page text-fg">
      <div ref={pin} className="sticky top-0 h-svh overflow-hidden">
        <div
          role="img"
          aria-label="A cracked phone comes apart into its layers, gets a new screen and closes again repaired"
          className="absolute inset-0"
        >
          <div
            ref={stage}
            className="absolute left-0 top-0 h-[1296px] w-[2304px] origin-top-left opacity-0 transition-opacity duration-700"
          >
            <div
              ref={group}
              className="invisible absolute inset-0"
              style={{ transformOrigin: `${MIDDLE}px 610px` }}
            >
              {layers.map((l) => (
                <img
                  key={l.name}
                  data-layer
                  src={`/phone/parts/${l.name}.webp`}
                  alt=""
                  draggable={false}
                  className="absolute max-w-none select-none"
                  style={{ left: l.x, top: l.y, width: l.w, height: l.h }}
                />
              ))}
            </div>
            <img
              ref={repaired}
              src="/phone/parts/repaired.webp"
              alt=""
              draggable={false}
              className="absolute max-w-none select-none opacity-0"
              style={fullPhone}
            />
            <img
              ref={cracked}
              src="/phone/parts/cracked.webp"
              alt=""
              fetchPriority="high"
              draggable={false}
              className="absolute max-w-none select-none"
              style={fullPhone}
            />
          </div>
        </div>

        {captions.map((c, i) => {
          const Heading = i === 0 ? "h1" : "h2";
          return (
            <div
              key={c.text}
              data-caption
              className="absolute inset-x-6 md:left-[6vw] top-[min(54svh,calc(100svh-19rem))] side:inset-x-auto side:left-[6vw] side:top-[calc(50%+1.5rem)] side:w-[41vw] side:-translate-y-1/2"
              style={i === 0 ? undefined : { visibility: "hidden" }}
            >
              {c.title && (
                <Heading
                  className={`font-display font-semibold leading-[1] tracking-[-0.03em] ${
                    i === 0
                      ? "text-[clamp(2.5rem,11.5vw,5rem)] side:text-[clamp(2rem,min(6.2vw,13svh),7.5rem)]"
                      : "text-[clamp(2.25rem,10vw,4.5rem)] side:text-[clamp(2rem,min(5vw,12svh),6rem)]"
                  }`}
                >
                  {c.title.split(" ").map((word, n) => (
                    <span key={n}>
                      <span data-word className="inline-block">{word}</span>{" "}
                    </span>
                  ))}
                </Heading>
              )}
              {c.parts && (
                <ul className="font-display text-[clamp(2rem,9vw,4rem)] font-semibold leading-tight tracking-[-0.03em] text-dim side:text-[clamp(1.75rem,min(4.4vw,11svh),5rem)]">
                  {PARTS.map((part) => (
                    <li key={part} data-part className="transition-colors duration-300">{part}</li>
                  ))}
                </ul>
              )}
              <p data-rest className="mt-4 max-w-md text-lg text-muted md:text-xl">{c.text}</p>
              {c.cta && (
                <div data-rest className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <a href="#book" className="rounded-full bg-brand px-6 py-3 font-semibold text-black">
                    Book a repair
                  </a>
                  <a
                    href={waLink("Hi Buzzmeeh, I need a repair.")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-3 font-semibold underline underline-offset-4"
                  >
                    WhatsApp us
                  </a>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
