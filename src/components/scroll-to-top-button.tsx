"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const SCROLL_TOP_VISIBILITY_OFFSET = 320;

export function ScrollToTopButton() {
  const topMarker = useRef<HTMLSpanElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const marker = topMarker.current;
    if (!marker) return;

    // Watch the page origin once per threshold crossing, without a per-frame scroll listener.
    const observer = new IntersectionObserver(([entry]) => setIsVisible(!entry.isIntersecting));
    observer.observe(marker);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <span
        ref={topMarker}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 w-px"
        style={{ height: SCROLL_TOP_VISIBILITY_OFFSET }}
      />
      <button
        type="button"
        aria-label="Scroll to top"
        disabled={!isVisible}
        aria-hidden={!isVisible}
        onClick={() => window.scrollTo({ top: 0 })}
        className={`theme-scroll-top-button fixed bottom-5 right-5 z-[72] inline-flex h-12 w-12 items-center justify-center rounded-full border transition-[opacity,translate,scale,background-color,border-color,color] duration-300 ease-out md:bottom-8 md:right-8 ${
          isVisible
            ? "pointer-events-auto translate-y-0 opacity-100 scale-100"
            : "pointer-events-none translate-y-4 opacity-0 scale-95"
        }`}
      >
        <ArrowUp className="h-4.5 w-4.5" />
      </button>
    </>
  );
}
