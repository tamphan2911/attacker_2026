"use client";

import { pickLocalizedText, pickText } from "@/lib/site";
import { useSiteState } from "@/components/providers/site-state-provider";
import type { EditableJudgeRoundSection, JudgeProfile, Locale } from "@/types/site";

function JudgeCompactCard({ judge }: { judge: JudgeProfile }) {
  const { locale } = useSiteState();
  const position = pickText(locale, judge.role);
  const displayPosition = position || (locale === "en" ? "Position to be updated" : "Chức vụ đang cập nhật");
  const displayOrganization =
    pickLocalizedText(locale, judge.organization) || (locale === "en" ? "Organization to be updated" : "Đơn vị đang cập nhật");

  return (
    <article className="min-w-0">
      <div
        role="img"
        aria-label={judge.name}
        className="theme-panel-subtle aspect-[4/3] w-full rounded-lg bg-cover bg-[center_30%]"
        style={{ backgroundImage: `url(${judge.imageSrc})` }}
      />
      <h3 className="mt-4 text-base font-semibold leading-snug theme-text-strong">{judge.name}</h3>
      <p className="mt-1.5 text-sm leading-6 theme-text-body">{displayPosition}</p>
      <p className="mt-1 text-sm leading-6 theme-text-muted">{displayOrganization}</p>
    </article>
  );
}

function JudgeSectionHeading({
  eyebrow,
  title,
}: {
  eyebrow: string;
  title: string;
}) {
  return (
    <div className="max-w-3xl space-y-3">
      <p className="theme-eyebrow text-sm font-semibold">{eyebrow}</p>
      <h2 className="theme-heading theme-text-strong text-2xl font-bold leading-tight md:text-[2rem]">
        {title}
      </h2>
    </div>
  );
}

function PanelSizeBadge({
  label,
  count,
}: {
  label: string;
  count: number;
}) {
  return (
    <div className="inline-flex shrink-0 items-baseline gap-3">
      <p className="text-sm font-medium theme-text-soft">{label}</p>
      <p className="theme-accent font-mono text-xl font-medium">{count}</p>
    </div>
  );
}

function getMergedRoundTitle(locale: Locale) {
  return locale === "en" ? "Round 1 and Round 2 judges" : "Giám khảo Vòng 1 và Vòng 2";
}

function getMergedRoundEyebrow(locale: Locale) {
  return locale === "en" ? "Evaluation rounds" : "Các vòng đánh giá";
}

export function JudgesPage() {
  const { locale, judges, pageContent } = useSiteState();
  const sections = pageContent.judges.roundSections;
  const finalSection = sections.find((section) => section.round === "round-3");
  const earlyRoundJudges = judges.filter((judge) =>
    judge.rounds.some((round) => round === "round-1" || round === "round-2"),
  );

  const renderJudgeSection = ({
    key,
    section,
    sectionJudges,
    eyebrow,
    title,
    showPanelSize = false,
  }: {
    key: string;
    section?: EditableJudgeRoundSection;
    sectionJudges: JudgeProfile[];
    eyebrow?: string;
    title?: string;
    showPanelSize?: boolean;
  }) => {
    if (sectionJudges.length === 0) {
      return null;
    }

    const sectionEyebrow = eyebrow ?? (section ? pickText(locale, section.eyebrow) : "");
    const sectionTitle = title ?? (section ? pickText(locale, section.title) : "");

    return (
      <section key={key} className="space-y-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <JudgeSectionHeading eyebrow={sectionEyebrow} title={sectionTitle} />
          {showPanelSize ? (
            <PanelSizeBadge
              label={pickText(locale, pageContent.judges.panelSizeLabel)}
              count={sectionJudges.length}
            />
          ) : null}
        </div>

        <div className="grid gap-x-5 gap-y-9 border-t theme-border pt-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {sectionJudges.map((judge) => (
            <JudgeCompactCard key={judge.id} judge={judge} />
          ))}
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-14">
      {finalSection
        ? renderJudgeSection({
            key: finalSection.round,
            section: finalSection,
            sectionJudges: judges.filter((judge) => judge.rounds.includes(finalSection.round)),
            showPanelSize: true,
          })
        : null}

      {renderJudgeSection({
        key: "round-1-round-2",
        sectionJudges: earlyRoundJudges,
        eyebrow: getMergedRoundEyebrow(locale),
        title: getMergedRoundTitle(locale),
      })}
    </div>
  );
}
