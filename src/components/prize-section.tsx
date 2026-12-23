import { pickText } from "@/lib/site";
import type { Locale, SitePageContent } from "@/types/site";
import "./prize-section.css";

interface PrizeSectionProps {
  locale: Locale;
  content: SitePageContent["home"] | SitePageContent["competition"];
}

export function PrizeSection({ locale, content }: PrizeSectionProps) {
  const { rewards, rewardCards, emergingReward, emergingRewardOpportunityNote } = content;
  const category = pickText(locale, emergingReward.eyebrow).trim();

  return (
    <section id="prizes" className="season-prizes">
      <p className="theme-eyebrow text-sm font-medium">{pickText(locale, rewards.eyebrow)}</p>
      <h2 className="theme-heading">{locale === "vi" ? "Cơ cấu giải thưởng" : "Prize structure"}</h2>
      <div className="season-prize-layout">
        <ol className="season-placements">
          {rewardCards.map((award) => {
            const rank = pickText(locale, award.rank);
            const place = rank.trim().match(/^(?:hạng\s+)?(\d+)(?:(?:st|nd|rd|th) place)?$/i);
            return (
              <li key={award.rank.en}>
                <span className="season-place">
                  {place ? (
                    <>
                      <span aria-hidden="true">{place[1].padStart(2, "0")}</span>
                      <span className="sr-only">{rank}</span>
                    </>
                  ) : rank}
                </span>
                <div>
                  <h3 className="font-semibold">{pickText(locale, award.title)}</h3>
                  <p className="theme-text-muted mt-1 text-sm leading-relaxed">{pickText(locale, award.note)}</p>
                </div>
                <strong>{pickText(locale, award.amount)}</strong>
              </li>
            );
          })}
        </ol>
        <aside className="season-emerging">
          {category && <p className="theme-eyebrow mb-2 text-sm font-medium">{category}</p>}
          <h3 className="text-lg font-semibold">{pickText(locale, emergingReward.title)}</h3>
          <p className="theme-accent mt-2 text-2xl font-semibold">{pickText(locale, emergingReward.amount)}</p>
          <p className="theme-text-body mt-4 text-sm leading-6">{pickText(locale, emergingReward.note)}</p>
          <p className="theme-text-muted theme-border mt-5 border-t pt-5 text-sm leading-6">
            {pickText(locale, emergingRewardOpportunityNote)}
          </p>
        </aside>
      </div>
    </section>
  );
}
