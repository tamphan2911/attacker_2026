"use client";

import { ArrowUp } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Locale } from "@/types/site";

const SCROLL_TOP_VISIBILITY_OFFSET = 320;

export function ScrollToTopButton({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    let frameId = 0;

    const handleScroll = () => {
      if (frameId !== 0) {
        return;
      }

      frameId = window.requestAnimationFrame(() => {
        setIsVisible(window.scrollY > SCROLL_TOP_VISIBILITY_OFFSET);
        frameId = 0;
      });
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (frameId !== 0) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, [pathname]);

  return (
    <button
      type="button"
      aria-label={locale === "en" ? "Scroll to top" : "Lên đầu trang"}
      disabled={!isVisible}
      aria-hidden={!isVisible}
      onClick={() => window.scrollTo({ top: 0 })}
      className={`theme-scroll-top-button fixed bottom-5 right-5 z-40 inline-flex h-11 w-11 items-center justify-center rounded-md border transition-opacity duration-150 md:bottom-8 md:right-8 ${
        isVisible ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <ArrowUp className="h-4.5 w-4.5" />
    </button>
  );
}
