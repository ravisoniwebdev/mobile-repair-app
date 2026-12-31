"use client";

import { useEffect, useState } from "react";
import { brand } from "@/lib/brand";
import ThemeToggle from "@/components/ThemeToggle";

export default function SiteHeader() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-transparent bg-page/85 backdrop-blur-md data-[menu-open=true]:border-line">
      <nav className="mx-auto flex h-14 max-w-[90rem] items-center justify-between px-6 md:h-16 md:px-10" aria-label="Main navigation">
        <a href="#top" onClick={close} className="font-display text-xl font-semibold">
          {brand.name}
        </a>

        <div className="hidden items-center gap-6 text-sm sm:flex">
          <a href="#services" className="decoration-brand decoration-2 underline-offset-8 hover:underline">Services</a>
          <a href="#faq" className="decoration-brand decoration-2 underline-offset-8 hover:underline">Questions</a>
          <ThemeToggle />
          <a href="#book" className="rounded-full bg-brand px-4 py-1.5 font-semibold text-black transition-colors hover:bg-[#ff4a4d]">Book</a>
        </div>

        <div className="flex items-center gap-1 sm:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            className="grid h-10 w-10 cursor-pointer place-items-center rounded-full transition-colors hover:bg-fg/10"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-none stroke-current stroke-2 [stroke-linecap:round]">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </nav>

      <div
        id="mobile-menu"
        className={`${open ? "grid" : "hidden"} absolute inset-x-0 top-14 min-h-[calc(100dvh-3.5rem)] grid-rows-[1fr_auto] bg-page px-6 pb-8 pt-10 sm:hidden`}
      >
        <div className="flex flex-col">
          {[
            ["Services", "#services"],
            ["Questions", "#faq"],
            ["Book a repair", "#book"],
          ].map(([label, href], index) => (
            <a
              key={href}
              href={href}
              onClick={close}
              className="flex items-center justify-between border-b border-line py-5 font-display text-3xl font-semibold"
            >
              {label}
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-none stroke-current stroke-2">
                <path d={index === 2 ? "M5 12h14M13 6l6 6-6 6" : "M5 12h14M13 6l6 6-6 6"} />
              </svg>
            </a>
          ))}
        </div>
        <p className="mt-10 text-sm text-muted">Doorstep repair across 15 Indian cities</p>
      </div>
    </header>
  );
}
