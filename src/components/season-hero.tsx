"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowDown, ArrowUpRight, ChevronLeft, ChevronRight, History } from "lucide-react";
import { pickText } from "@/lib/site";
import type { Locale, SitePageContent } from "@/types/site";

type Slides = SitePageContent["home"]["heroSlides"];

interface SeasonHeroProps {
  slides: Slides;
  locale: Locale;
  seasonDates?: string;
}

export function SeasonHero({ slides, locale, seasonDates }: SeasonHeroProps) {
  const [page, setPage] = useState(0);
  const index = page % slides.length;
  const slide = slides[index];
  const en = locale === "en";
  const cover = index === 0;
  const custom = slide.image && !["/attacker-flight.png", "/theme-hero-1.jpg", "/theme-hero-2.jpg", "/theme-feature-1.jpg"].includes(slide.image);
  const eyebrow = pickText(locale, slide.eyebrow).trim();
  const label = cover && (!eyebrow || eyebrow === "Attacker 2027")
    ? seasonDates || (en ? "New season · Vietnam" : "Mùa giải mới · Việt Nam")
    : eyebrow;

  return (
    <section className="season-hero" aria-label={en ? "Competition highlights" : "Điểm nhấn cuộc thi"}>
      <div className="flight-wrap">
        <div className="flight-copy" aria-live="polite" aria-atomic="true">
          <p className="flight-label">{label}</p>
          <h1 className={cover ? "flight-heading" : "sr-only"}>ATTACKER <span>2027</span></h1>
          {cover ? (
            <p className="flight-title">{pickText(locale, slide.title)}</p>
          ) : (
            <h2 className="flight-feature">{pickText(locale, slide.title)}</h2>
          )}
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
          <div className={custom ? "flight-poster" : "flight-emblem"}>
            <Image
              src={custom ? slide.image : "/attacker-flight.png"}
              alt={custom ? pickText(locale, slide.title) : ""}
              width={1280}
              height={1280}
              preload={cover}
              sizes="(max-width: 767px) 70vw, (max-width: 1280px) 46vw, 580px"
              unoptimized={slide.image.startsWith("/api/")}
            />
          </div>
        </div>
        <div className="flight-controls">
          {slides.length > 1 && (
            <div className="flight-deck">
              <button type="button" onClick={() => setPage((index + slides.length - 1) % slides.length)}
                aria-label={en ? "Previous slide" : "Trang trước"}><ChevronLeft size={17} /></button>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div className="flight-bar"><i style={{ width: `${100*(index+1)/slides.length}%` }} /></div>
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
