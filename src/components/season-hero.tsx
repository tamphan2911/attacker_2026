"use client";

import Image from "next/image";
import Link from "next/link";
import { memo, useState } from "react";
import { ArrowDown, ArrowUpRight, ChevronLeft, ChevronRight, History } from "lucide-react";
import { pickText } from "@/lib/site";
import type { Locale, SitePageContent } from "@/types/site";

type Slides = SitePageContent["home"]["heroSlides"];

const SignalArt = memo(function SignalArt() {
  return (
    <svg aria-hidden="true" className="signal-art" viewBox="0 0 900 690" fill="none">
      <defs>
        <linearGradient id="tide">
          <stop stopColor="#0062ff" stopOpacity="0" />
          <stop offset=".42" stopColor="#359cff" />
          <stop offset=".72" stopColor="#72fbff" />
          <stop offset="1" stopColor="#abf5ff" stopOpacity=".12" />
        </linearGradient>
      </defs>
      <g stroke="url(#tide)">
        {Array.from({ length: 36 }, (_, i) => (
          <path key={i} opacity={i % 6 === 0 ? .85 : .32}
            d={`M-220 ${660-i*5} C230 ${590+i*6} 540 ${200+i*12} 1150 ${80-i*10}`} />
        ))}
      </g>
      <g transform="rotate(-26 470 340)" stroke="#9deaff" opacity=".5">
        <ellipse cx="470" cy="340" rx="443" ry="222" strokeDasharray="2 8" />
        <ellipse cx="470" cy="340" rx="370" ry="303" strokeOpacity=".34" />
        <circle cx="100" cy="340" r="5" fill="#6df9ff" />
        <circle cx="842" cy="220" r="4" fill="white" />
      </g>
    </svg>
  );
});

export function SeasonHero({ slides, locale }: { slides: Slides; locale: Locale }) {
  const [page, setPage] = useState(0);
  const index = page % slides.length;
  const slide = slides[index];
  const en = locale === "en";
  const cover = index === 0;
  const custom = slide.image && !["/attacker-flight.png", "/theme-hero-1.jpg", "/theme-hero-2.jpg", "/theme-feature-1.jpg"].includes(slide.image);
  return (
    <section className="season-hero" aria-label={en ? "Competition highlights" : "Điểm nhấn cuộc thi"}>
      <div className="flight-grid" aria-hidden="true" />
      <div className="flight-wrap">
        <div className="flight-copy" aria-live="polite" aria-atomic="true">
          <div className="flight-label"><i />{cover ? (en ? "New season · Vietnam" : "Mùa giải mới · Việt Nam") : pickText(locale, slide.eyebrow)}</div>
          <h1 className={cover ? "flight-heading" : "sr-only"}>ATTACKER <span>2027</span></h1>
          {cover ? <p className="flight-title">{pickText(locale, slide.title)}</p> :
            <h2 className="flight-feature">{pickText(locale, slide.title)}</h2>}
          <p className="flight-detail">{pickText(locale, slide.description)}</p>
          <div className="flight-links">
            <Link href={slide.primaryCta.href || "/competition"} className="flight-main">
              {pickText(locale, slide.primaryCta.label)}<ArrowUpRight size={19} />
            </Link>
            {cover ? (
              <Link href="/organizer/seasons/2026">
                <History size={17} />{en ? "2026 highlights" : "Dấu ấn 2026"}
              </Link>
            ) : (
              <Link href={slide.secondaryCta.href || "/competition/timeline"}>
                {pickText(locale, slide.secondaryCta.label)}<ArrowUpRight size={17} />
              </Link>
            )}
          </div>
        </div>
        <div className="flight-scene">
          <SignalArt />
          <div className={custom ? "flight-poster" : "flight-emblem"}>
            <Image src={custom ? slide.image : "/attacker-flight.png"} alt={custom ? pickText(locale, slide.title) : ""}
              width={1280} height={1280} preload={cover} sizes="(max-width: 767px) 70vw, (max-width: 1280px) 46vw, 584px"
              unoptimized={slide.image.startsWith("/api/")} />
          </div>
          <div className="flight-spark" aria-hidden="true" />
        </div>
        <div className="flight-controls">
          {slides.length > 1 && (
            <div className="flight-deck">
              <button type="button" onClick={() => setPage((index + slides.length - 1) % slides.length)}
                aria-label={en ? "Previous slide" : "Trang trước"}><ChevronLeft size={17} /></button>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div className="flight-bar"><i style={{ transform: `scaleX(${(index + 1) / slides.length})` }} /></div>
              <span>{String(slides.length).padStart(2, "0")}</span>
              <button type="button" onClick={() => setPage((index + 1) % slides.length)}
                aria-label={en ? "Next slide" : "Trang tiếp theo"}><ChevronRight size={17} /></button>
            </div>
          )}
          <a className="flight-scroll" href="#challenge-format">
            {en ? "Explore" : "Khám phá"}<ArrowDown size={16} />
          </a>
        </div>
      </div>
    </section>
  );
}
