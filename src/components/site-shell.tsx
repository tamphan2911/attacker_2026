"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { MoonStar, SunMedium } from "lucide-react";

import { useSiteState } from "@/components/providers/site-state-provider";
import { ScrollToTopButton } from "@/components/scroll-to-top-button";

export function SiteShell({ children }: { children: ReactNode }) {
  const { theme, locale, setTheme, setLocale } = useSiteState();
  const en = locale === "en";

  return (
    <div data-theme={theme} className="theme-shell relative min-h-screen overflow-x-clip">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.2] [mask-image:linear-gradient(180deg,rgba(0,0,0,0.55),transparent_72%)]"
        style={{
          backgroundImage:
            "linear-gradient(var(--grid-line) 1px, transparent 1px), linear-gradient(90deg, var(--grid-line) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />
      <div className="relative flex min-h-screen flex-col">
        <header className="sticky top-0 z-50">
          <div className="theme-topbar text-center text-xs font-semibold text-white py-2">
            {en ? "Season preview · Registration is not open yet" : "Thông tin dự kiến · Chưa mở đăng ký dự thi"}
          </div>
          <div className="theme-navbar border-b backdrop-blur-2xl">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 md:px-8">
              <a href="/">
                <Image alt="Attacker 2027" width={192} height={44} src={theme === "light" ? "/attacker-2027.svg" : "/attacker-2027-white.svg"} className="max-w-[46vw]" />
              </a>
              <nav className="hidden sm:flex gap-6 text-sm font-semibold">
                <a href="/">{en ? "Home" : "Trang chủ"}</a>
                <a href="/#prizes">{en ? "Prizes" : "Giải thưởng"}</a>
                <a href="/organizer/seasons/2026">{en ? "2026 highlights" : "Dấu ấn 2026"}</a>
              </nav>
              <div className="flex gap-2">
                <button className="theme-chip grid size-10 place-items-center rounded-full border" aria-label={en ? "Change theme" : "Đổi giao diện"} onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
                  {theme === "light" ? <MoonStar size={17} /> : <SunMedium size={17} />}
                </button>
                <button className="theme-chip size-10 rounded-full border text-sm font-semibold" onClick={() => setLocale(en ? "vi" : "en")}>{en ? "VI" : "EN"}</button>
              </div>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-12 pt-6 md:px-8 md:pt-8">
          {children}
        </main>
        <footer className="theme-footer border-t">
          <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-4 px-4 py-8 text-sm font-semibold md:px-8">
            <a href="/">Attacker 2027</a>
            <a href="/organizer/seasons/2026">{en ? "2026 highlights" : "Dấu ấn 2026"}</a>
            <a href="mailto:attacker@uel.edu.vn">attacker@uel.edu.vn</a>
          </div>
        </footer>
        <ScrollToTopButton />
      </div>
    </div>
  );
}
