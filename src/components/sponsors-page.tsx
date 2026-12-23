"use client";

import Image from "next/image";

import { pickText } from "@/lib/site";
import { useSiteState } from "@/components/providers/site-state-provider";
import { Surface } from "@/components/site-ui";
import type { LocalizedText } from "@/types/site";

function getSponsorTierStyle(tier: LocalizedText) {
  const normalized = `${tier.en} ${tier.vi}`.toLowerCase();

  if (normalized.includes("strategic") || normalized.includes("chiến lược")) {
    return "border-transparent bg-[var(--navy)] text-white";
  }

  if (normalized.includes("diamond")) {
    return "border border-cyan-200/50 bg-blue-50 text-slate-900";
  }

  if (normalized.includes("gold")) {
    return "border border-amber-200/70 bg-amber-50 text-amber-950";
  }

  if (normalized.includes("silver")) {
    return "border border-slate-300/80 bg-slate-100 text-slate-800";
  }

  if (normalized.includes("bronze")) {
    return "border border-orange-200/70 bg-orange-50 text-orange-950";
  }

  return "theme-panel-strong theme-text-body border theme-border";
}

export function SponsorsPage() {
  const { locale, pageContent, sponsors } = useSiteState();
  const visibleSponsors = sponsors.filter((sponsor) => !sponsor.hidden);

  return (
    <div className="space-y-8">
      <h1 className="theme-heading theme-text-strong text-3xl font-bold md:text-[2.5rem]">
        {pickText(locale, pageContent.sponsors.header.eyebrow)}
      </h1>

      <section className="grid gap-6 xl:grid-cols-2">
        {visibleSponsors.map((sponsor, index) => (
          <Surface key={`${sponsor.name}-${index}`} className="overflow-hidden px-6 py-6">
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="relative flex h-32 w-full items-center justify-center overflow-hidden rounded-control bg-white px-6 py-5">
                  <div className="relative h-full w-full">
                    <Image
                      src={sponsor.logoSrc}
                      alt={sponsor.name}
                      fill
                      sizes="(max-width: 768px) calc(100vw - 5rem), 32rem"
                      unoptimized={sponsor.logoSrc.startsWith("/api/sponsor-images/")}
                      className="object-contain object-center"
                    />
                  </div>
                </div>
                <div
                  className={`max-w-full rounded-control px-2.5 py-1 text-xs font-semibold ${getSponsorTierStyle(sponsor.tier)}`}
                >
                  {pickText(locale, sponsor.tier)}
                </div>
              </div>

              <div>
                <p className="theme-heading text-2xl font-bold theme-text-strong">{sponsor.name}</p>
                <p className="mt-2 text-sm theme-text-soft">{pickText(locale, sponsor.category)}</p>
                <p className="mt-5 text-sm leading-7 theme-text-muted">{pickText(locale, sponsor.description)}</p>
              </div>
            </div>
          </Surface>
        ))}
      </section>
    </div>
  );
}
