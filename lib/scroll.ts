export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export const smooth = (a: number, b: number, n: number) => {
  const t = clamp01((n - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// 0 when a tall pinned section reaches the top, 1 when it ends
export const pinProgress = (el: HTMLElement) =>
  clamp01(
    -el.getBoundingClientRect().top /
      Math.max(1, el.offsetHeight - window.innerHeight)
  );

export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Runs a callback on every frame, only while the element is on screen
export function whileVisible(el: HTMLElement, tick: (time: number) => void) {
  let frame = 0;
  const loop = (time: number) => {
    tick(time);
    frame = requestAnimationFrame(loop);
  };
  const observer = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) frame = requestAnimationFrame(loop);
  });
  observer.observe(el);
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}

// Text beside the picture. Keep in step with the "side" variant in app/globals.css
export const SIDE_LAYOUT = "(min-aspect-ratio: 11/10) and (min-width: 640px)";
