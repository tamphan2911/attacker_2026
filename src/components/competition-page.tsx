"use client";

import { Check } from "lucide-react";

import { getCompetitionRoundWindow } from "@/lib/competition";
import { formatDateRangeLabel, pickText } from "@/lib/site";
import { OrganizerContent } from "@/components/organizer-page";
import { PrizeSection } from "@/components/prize-section";
import { useSiteState } from "@/components/providers/site-state-provider";

export function CompetitionPage() {
  const { locale, pageContent, timelineItems } = useSiteState();
  const competitionHighlightItems =
    pageContent.competition.highlights.length > 0
      ? pageContent.competition.highlights
      : [];
  const highlightItems = competitionHighlightItems.filter((item) => {
    const titleText = `${item.title.en} ${item.title.vi}`.toLowerCase();

    return !(
      /\b20\d{2}\b/.test(titleText) &&
      (titleText.includes("momentum") || titleText.includes("động lực") || titleText.includes("dong luc"))
    );
  });
  const roundCards =
    pageContent.competition.roundCards.length > 0
      ? pageContent.competition.roundCards
      : [];
  const competitionDisplayTitle =
    locale === "vi" ? "Cuộc thi ý tưởng Fintech dành cho sinh viên Việt Nam" : "Vietnamese student fintech idea competition";
  const competitionJourneyTitle =
    locale === "vi" ? "Hành trình đồng hành cùng chuyên gia" : "A journey guided by experts";

  return (
    <div className="space-y-14 md:space-y-20">
      <div className="space-y-8">
        <section className="scroll-mt-28 space-y-3 pt-4">
          <p className="theme-eyebrow text-sm font-semibold">
            {pickText(locale, pageContent.competition.intro.eyebrow)}
          </p>
          <h1 className="theme-heading theme-text-strong text-3xl font-semibold text-balance md:text-[2.85rem] md:leading-[1.15]">
            {competitionDisplayTitle}
          </h1>
        </section>

        <section className="grid gap-6 lg:grid-cols-3 lg:gap-10">
          {highlightItems.map((item) => (
            <div key={item.title.en} className="border-t theme-border pt-5">
              <h2 className="text-lg font-semibold theme-text-strong">{pickText(locale, item.title)}</h2>
              <p className="mt-2 text-sm leading-7 theme-text-muted">{pickText(locale, item.description)}</p>
            </div>
          ))}
        </section>
      </div>

      <section id="competition-journey" className="scroll-mt-28 space-y-6">
        <div className="space-y-3">
          <p className="theme-eyebrow text-sm font-semibold">
            {pickText(locale, pageContent.competition.rounds.eyebrow)}
          </p>
          <h2 className="theme-heading theme-text-strong text-3xl font-semibold text-balance md:text-[2.55rem] md:leading-[1.15]">
            {competitionJourneyTitle}
          </h2>
          <p className="max-w-4xl theme-text-muted text-base leading-8 md:text-lg">
            {pickText(locale, pageContent.competition.rounds.description)}
          </p>
        </div>

        <div className="border-t-2 border-[var(--brand)]">
          {roundCards.map((item) => {
            const roundKey = item.id === "01" ? "round-1" : item.id === "02" ? "round-2" : "round-3";
            const roundWindow = getCompetitionRoundWindow(roundKey, timelineItems);

            return (
              <article
                key={item.id}
                className="grid gap-5 border-b theme-border py-7 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-10 lg:py-9"
              >
                <div>
                  <p className="theme-accent text-sm font-semibold">{pickText(locale, item.label)}</p>
                  <h3 className="theme-heading mt-2 text-2xl font-semibold theme-text-strong">
                    {pickText(locale, item.title)}
                  </h3>
                  <p className="mt-3 text-sm leading-6 tabular-nums theme-text-soft">
                    {roundWindow
                      ? formatDateRangeLabel(locale, roundWindow.startDate, roundWindow.endDate, roundWindow.startTime, roundWindow.endTime)
                      : pickText(locale, item.duration)}
                  </p>
                </div>
                <div>
                  <p className="max-w-3xl text-base leading-8 theme-text-body">
                    {pickText(locale, item.description)}
                  </p>
                  <ul className="mt-5 grid gap-3 md:grid-cols-3 md:gap-6">
                    {item.deliverables.map((deliverable) => (
                      <li key={deliverable.en} className="flex items-start gap-2 text-sm leading-6 theme-text-muted">
                        <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 theme-accent" />
                        {pickText(locale, deliverable)}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <PrizeSection locale={locale} content={pageContent.competition} />

      <OrganizerContent
        heroImageOverride={pageContent.competition.legacyHeroImage || pageContent.organizer.heroImage}
        showGallery={false}
        showSeasonIntroCopy={false}
      />
    </div>
  );
}
