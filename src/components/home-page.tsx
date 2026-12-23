"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";

import { PrizeSection } from "@/components/prize-section";
import { SeasonHero } from "@/components/season-hero";
import { useSiteState, type SiteDataApiPayload } from "@/components/providers/site-state-provider";
import { defaultPageContent } from "@/data/site-content";
import { pickText } from "@/lib/site";
import "./season-home.css";

function getHeroImageSignature(content: typeof defaultPageContent) {
  return content.home.heroSlides.map((slide) => slide.image).join("|");
}

export function HomePage({ initialSiteData }: { initialSiteData?: SiteDataApiPayload }) {
  const { locale, pageContent, sponsors } = useSiteState();
  const [expandedTestimonials, setExpandedTestimonials] = useState<Set<string>>(() => new Set());
  const shouldUseInitialSiteData =
    Boolean(initialSiteData) && getHeroImageSignature(pageContent) === getHeroImageSignature(defaultPageContent);
  const displayPageContent = shouldUseInitialSiteData && initialSiteData ? initialSiteData.pageContent : pageContent;
  const displaySponsors = shouldUseInitialSiteData && initialSiteData ? initialSiteData.sponsors : sponsors;
  const { home, footer } = displayPageContent;
  const heroSlides = home.heroSlides.length ? home.heroSlides : defaultPageContent.home.heroSlides;
  const timeline = footer.snapshotItems.find((item) => item.label.en === "Timeline");
  const metricItems = home.metrics.length ? home.metrics : defaultPageContent.home.metrics;
  const visibleMetricItems = metricItems.filter((item) => !/momentum/i.test(item.label.en));
  const visibleSponsors = displaySponsors.filter((sponsor) => !sponsor.hidden);
  const testimonialsTitle = locale === "vi" ? "Cảm nhận từ các mùa trước" : "Voices from earlier seasons";

  const toggleTestimonial = (key: string) => {
    setExpandedTestimonials((current) => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  return (
    <div className="season-home pb-8">
      <SeasonHero
        slides={heroSlides}
        locale={locale}
        seasonDates={timeline && pickText(locale, timeline.value)}
      />
      <div id="challenge-format" className="season-stats">
        {visibleMetricItems.map((item) => (
          <div key={item.value + item.label.en}>
            <p className="theme-heading">{item.value}</p>
            <h2>{pickText(locale, item.label)}</h2>
            <p>{pickText(locale, item.note)}</p>
          </div>
        ))}
      </div>
      <p className="season-provisional">
        {locale === "en"
          ? "The 2027 format, prizes and dates are provisional and based on the 2026 season."
          : "Thể lệ, giải thưởng và lịch thi 2027 dự kiến dựa trên mùa giải 2026."}
        <Link href="/competition/timeline">{locale === "en" ? "See timeline" : "Xem lịch thi"} <ArrowRight size={16} /></Link>
      </p>

      <PrizeSection
        locale={locale}
        content={home.rewardCards.length ? home : { ...home, rewardCards: defaultPageContent.home.rewardCards }}
      />

      {visibleSponsors.length > 0 && (
        <section>
          <div className="season-section-title">
            <h2 className="theme-heading">{pickText(locale, home.sponsors.eyebrow)}</h2>
            <Link href="/competition/sponsors">
              {pickText(locale, home.sponsorsStripLinkLabel)}
              <ArrowRight size={16} />
            </Link>
          </div>
          <ul className="season-sponsors">
            {visibleSponsors.map((sponsor) => (
              <li key={sponsor.name}>
                <Image
                  src={sponsor.logoSrc}
                  alt={sponsor.name}
                  width={196}
                  height={72}
                  unoptimized={sponsor.logoSrc.startsWith("/api/sponsor-images/")}
                  className="h-14 w-full object-contain md:h-16"
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {home.testimonials.length > 0 && (
        <section>
          <p className="theme-eyebrow mb-2 text-sm font-medium">
            {pickText(locale, home.testimonialsSection.eyebrow)}
          </p>
          <div className="season-section-title">
            <h2 className="theme-heading">{testimonialsTitle}</h2>
            <Link href="/competition#competition-journey">
              {pickText(locale, home.testimonialsLinkLabel)}
              <ArrowRight size={16} />
            </Link>
          </div>
          <div className="season-rail" role="region" tabIndex={0} aria-label={testimonialsTitle}>
            {home.testimonials.map((item) => {
              const employment = item.currentEmployment && pickText(locale, item.currentEmployment).trim();
              const quote = pickText(locale, item.quote);
              const isExpanded = expandedTestimonials.has(item.id);
              const canExpand = quote.length > 220;
              return (
                <figure key={item.id}>
                  <figcaption className="flex items-center gap-3">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full">
                      <Image src={item.avatarImageSrc} alt="" fill sizes="56px" className="object-cover" />
                    </div>
                    <div>
                      <p className="font-semibold">{item.name}</p>
                      <p className="theme-text-soft mt-1 text-sm">{pickText(locale, item.competitionRole)}</p>
                    </div>
                  </figcaption>
                  <blockquote className={`theme-text-body mt-5 text-sm leading-7 ${canExpand && !isExpanded ? "line-clamp-4" : ""}`}>
                    &ldquo;{quote}&rdquo;
                  </blockquote>
                  {canExpand && (
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleTestimonial(item.id)}
                      className="theme-accent mt-2 self-start py-1 text-sm font-semibold"
                    >
                      {isExpanded
                        ? locale === "en" ? "Show less" : "Thu gọn"
                        : locale === "en" ? "See more" : "Xem thêm"}
                    </button>
                  )}
                  <div className="theme-text-muted mt-auto pt-6 text-sm leading-6">
                    <p>{item.university}</p>
                    {employment && <p>{employment}</p>}
                  </div>
                </figure>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
