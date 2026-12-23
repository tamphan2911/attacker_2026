"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  FileDown,
  FileText,
} from "lucide-react";

import { useSiteState } from "@/components/providers/site-state-provider";
import { Surface } from "@/components/site-ui";
import { getCompetitionRoundWindow } from "@/lib/competition";
import {
  reportTemplateFileDefinitions,
  type ReportTemplateFileId,
} from "@/lib/report-template-files";
import { rubricFileDefinitions, type RubricFileId } from "@/lib/rubric-files";
import { formatDateRangeLabel, pickText } from "@/lib/site";

const roundRubricLinks: Record<"01" | "02" | "03", RubricFileId> = {
  "01": "round-1-essay",
  "02": "round-2-report",
  "03": "round-3-final-presentation",
};

const roundTemplateLinks: Partial<Record<"01" | "02" | "03", ReportTemplateFileId>> = {
  "02": "round-2-report-template",
};

function renderInlineRichText(text: string) {
  const parts: React.ReactNode[] = [];
  const pattern = /(\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\))/gu;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    if (match[2]) {
      parts.push(<strong key={`strong-${match.index}`}>{match[2]}</strong>);
    } else if (match[3]) {
      parts.push(<em key={`em-${match.index}`}>{match[3]}</em>);
    } else if (match[4] && match[5]) {
      parts.push(
        <a
          key={`link-${match.index}`}
          href={match[5]}
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-[var(--brand)] underline-offset-4 hover:underline"
        >
          {match[4]}
        </a>,
      );
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

function RichRulesText({ body }: { body: string }) {
  const lines = body.split(/\n+/u).map((line) => line.trim()).filter(Boolean);
  if (!lines.length) {
    return null;
  }

  return (
    <div className="space-y-3">
      {lines.map((line, index) => {
        if (line.startsWith("## ")) {
          return (
            <h5 key={`${line}-${index}`} className="theme-heading text-lg font-semibold theme-text-strong">
              {renderInlineRichText(line.slice(3).trim())}
            </h5>
          );
        }

        if (line.startsWith("> ")) {
          return (
            <blockquote
              key={`${line}-${index}`}
              className="border-l-2 border-[var(--brand)] bg-blue-50 px-4 py-3 text-sm leading-7 theme-text-body dark:bg-sky-300/10"
            >
              {renderInlineRichText(line.slice(2).trim())}
            </blockquote>
          );
        }

        if (line.startsWith("- ")) {
          return (
            <ul key={`${line}-${index}`} className="list-disc pl-5 text-sm leading-7 theme-text-body">
              <li>{renderInlineRichText(line.slice(2).trim())}</li>
            </ul>
          );
        }

        if (/^\d+\.\s/u.test(line)) {
          return (
            <ol key={`${line}-${index}`} className="list-decimal pl-5 text-sm leading-7 theme-text-body">
              <li>{renderInlineRichText(line.replace(/^\d+\.\s/u, "").trim())}</li>
            </ol>
          );
        }

        return (
          <p key={`${line}-${index}`} className="text-sm leading-8 theme-text-body">
            {renderInlineRichText(line)}
          </p>
        );
      })}
    </div>
  );
}

function joinLocalizedRules(
  locale: "en" | "vi",
  rules: Array<{ en: string; vi: string }>,
) {
  return rules.map((item) => item[locale]).join("\n");
}

type PublicRubricRecord = {
  id: RubricFileId;
  downloadUrl: string;
};

type PublicReportTemplateRecord = {
  id: ReportTemplateFileId;
  downloadUrl: string;
};

function RoundDownloadCard({
  title,
  buttonLabel,
  unavailableLabel,
  downloadUrl,
  kind,
}: {
  title: string;
  buttonLabel: string;
  unavailableLabel: string;
  downloadUrl?: string;
  kind: "rubric" | "template";
}) {
  const Icon = kind === "rubric" ? FileDown : FileText;

  const content = (
    <>
      <span
        aria-hidden="true"
        className={`shrink-0 ${downloadUrl ? "theme-accent" : "text-amber-800 dark:text-amber-100"}`}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-normal leading-6 theme-text-body sm:text-[0.95rem]">
          {title}
        </span>
        {!downloadUrl ? (
          <span className="mt-0.5 block text-xs font-normal leading-5 text-amber-800 dark:text-amber-100">
            {unavailableLabel}
          </span>
        ) : null}
      </span>
    </>
  );

  if (downloadUrl) {
    return (
      <a
        href={downloadUrl}
        aria-label={buttonLabel}
        className="flex min-h-11 items-center gap-3 rounded-md text-left underline-offset-4 hover:underline"
      >
        {content}
      </a>
    );
  }

  return (
    <div aria-label={unavailableLabel} className="flex cursor-not-allowed items-center gap-3 min-h-11 text-left">
      {content}
    </div>
  );
}

const roundAnchors = {
  "01": "round-1-rules",
  "02": "round-2-rules",
  "03": "round-3-rules",
} as const;

const roundActionClass =
  "inline-flex h-11 w-11 items-center justify-center rounded-md border theme-border theme-accent transition-colors hover:bg-blue-50 dark:hover:bg-sky-300/10";
const unavailableActionClass =
  "inline-flex h-11 w-11 cursor-not-allowed items-center justify-center rounded-md border theme-border theme-text-muted opacity-60";
const roundTooltipClass =
  "theme-header-tooltip pointer-events-none absolute top-full right-0 z-20 mt-2 w-max max-w-[min(16rem,80vw)] rounded-md px-3 py-1.5 text-xs font-medium opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100";

export function RulesPage() {
  const { locale, pageContent, timelineItems } = useSiteState();
  const [rubricRecords, setRubricRecords] = useState<PublicRubricRecord[]>([]);
  const [reportTemplateRecords, setReportTemplateRecords] = useState<PublicReportTemplateRecord[]>([]);
  const generalHighlights = pageContent.rules.generalHighlights;
  const generalPolicyChecks = pageContent.rules.generalPolicyChecks;
  const rulesRounds = pageContent.rules.rounds;
  const rubricRecordById = new Map<RubricFileId, PublicRubricRecord>(
    rubricRecords.map((rubric) => [rubric.id, rubric]),
  );
  const reportTemplateRecordById = new Map<ReportTemplateFileId, PublicReportTemplateRecord>(
    reportTemplateRecords.map((template) => [template.id, template]),
  );

  useEffect(() => {
    let active = true;

    async function loadRubricRecords() {
      const response = await fetch("/api/rubrics", { cache: "no-store" });
      const payload = (await response.json().catch(() => null)) as { rubrics?: PublicRubricRecord[] } | null;

      if (active && response.ok) {
        setRubricRecords(payload?.rubrics ?? []);
      }
    }

    void loadRubricRecords().catch(() => {
      if (active) {
        setRubricRecords([]);
      }
    });

    async function loadReportTemplateRecords() {
      const response = await fetch("/api/report-templates", { cache: "no-store" });
      const payload = (await response.json().catch(() => null)) as { templates?: PublicReportTemplateRecord[] } | null;

      if (active && response.ok) {
        setReportTemplateRecords(payload?.templates ?? []);
      }
    }

    void loadReportTemplateRecords().catch(() => {
      if (active) {
        setReportTemplateRecords([]);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-10 md:space-y-14">
      <section id="general-rules" className="scroll-mt-36 space-y-8">
        <header className="space-y-3">
          <p className="text-sm font-semibold theme-eyebrow">
            {pickText(locale, pageContent.rules.coreRules.eyebrow)}
          </p>
          <h1 className="theme-heading text-3xl font-semibold theme-text-strong md:text-[2.85rem] md:leading-[1.15]">
            {pickText(locale, pageContent.rules.coreRules.title)}
          </h1>
        </header>

        <div className="grid gap-6 md:grid-cols-3 md:gap-10">
          {generalHighlights.map((item) => (
            <div key={item.title.en} className="border-t-2 border-[var(--brand)] pt-4">
              <h2 className="text-lg font-semibold theme-text-strong">
                {pickText(locale, item.title)}
              </h2>
              <p className="mt-2 text-sm leading-7 theme-text-muted">
                {pickText(locale, item.description)}
              </p>
            </div>
          ))}
        </div>

        <div className="border-t theme-border pt-7">
          <h2 className="theme-heading text-xl font-semibold theme-text-strong">
            {pickText(locale, pageContent.rules.generalPolicyChecksLabel)}
          </h2>
          <div className="mt-6 grid gap-6 xl:grid-cols-2 xl:gap-x-12">
            {generalPolicyChecks.map((item) => (
              <div key={item.title.en}>
                <h3 className="text-base font-semibold theme-eyebrow">{pickText(locale, item.title)}</h3>
                <p className="mt-2 text-sm leading-7 theme-text-muted">
                  {pickText(locale, item.description)}
                </p>
              </div>
            ))}
          </div>

          <Link
            href="/competition/timeline#general-timeline"
            className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold theme-accent underline-offset-4 hover:underline"
          >
            {pickText(locale, pageContent.rules.openTimelineOverviewLabel)}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="space-y-10 md:space-y-14">
        {rulesRounds.map((round) => {
          const roundKey = round.id === "01" ? "round-1" : round.id === "02" ? "round-2" : "round-3";
          const roundWindow = getCompetitionRoundWindow(roundKey, timelineItems);
          const anchor = roundAnchors[round.id as keyof typeof roundAnchors];
          const rubricId = roundRubricLinks[round.id as keyof typeof roundRubricLinks];
          const rubricDefinition = rubricFileDefinitions.find((definition) => definition.id === rubricId)!;
          const rubricRecord = rubricRecordById.get(rubricId);
          const templateId = roundTemplateLinks[round.id as keyof typeof roundTemplateLinks];
          const templateDefinition = templateId
            ? reportTemplateFileDefinitions.find((definition) => definition.id === templateId)
            : undefined;
          const templateRecord = templateId ? reportTemplateRecordById.get(templateId) : undefined;

          return (
            <section
              key={round.id}
              id={anchor}
              className="scroll-mt-36 border-t theme-border pt-8"
            >
              <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_360px] xl:gap-14">
                <div>
                  <p className="text-sm font-semibold theme-eyebrow">
                    {pickText(locale, round.label)}
                  </p>
                  <div className="mt-2">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="theme-heading min-w-0 text-2xl font-semibold theme-text-strong md:text-[2.2rem]">
                        {pickText(locale, round.title)}
                      </h2>
                      <div className="relative ml-auto flex shrink-0 items-center gap-2">
                        <div className="group">
                          {rubricRecord ? (
                            <a
                              href={rubricRecord.downloadUrl}
                              aria-label={pickText(locale, rubricDefinition.publicDownloadLabel)}
                              className={roundActionClass}
                            >
                              <FileDown className="h-4.5 w-4.5" />
                            </a>
                          ) : (
                            <button
                              type="button"
                              aria-disabled="true"
                              aria-label={pickText(locale, rubricDefinition.publicDownloadLabel)}
                              className={unavailableActionClass}
                            >
                              <FileDown className="h-4.5 w-4.5" />
                            </button>
                          )}
                          <span className={roundTooltipClass}>
                            {rubricRecord
                              ? pickText(locale, rubricDefinition.publicDownloadLabel)
                              : locale === "en"
                                ? "Rubric PDF is not uploaded yet"
                                : "Chưa có file rubric PDF"}
                          </span>
                        </div>
                        {templateDefinition ? (
                          <div className="group">
                            {templateRecord ? (
                              <a
                                href={templateRecord.downloadUrl}
                                aria-label={pickText(locale, templateDefinition.publicDownloadLabel)}
                                className={roundActionClass}
                              >
                                <FileText className="h-4.5 w-4.5" />
                              </a>
                            ) : (
                              <button
                                type="button"
                                aria-disabled="true"
                                aria-label={pickText(locale, templateDefinition.publicDownloadLabel)}
                                className={unavailableActionClass}
                              >
                                <FileText className="h-4.5 w-4.5" />
                              </button>
                            )}
                            <span className={roundTooltipClass}>
                              {templateRecord
                                ? pickText(locale, templateDefinition.publicDownloadLabel)
                                : locale === "en"
                                  ? "Round 2 report template is not uploaded yet"
                                  : "Chưa có file mẫu báo cáo Vòng 2"}
                            </span>
                          </div>
                        ) : null}
                        <div className="group">
                          <Link
                            href={`/competition/timeline#${roundKey}-timeline`}
                            aria-label={
                              locale === "en"
                                ? "Open this round on the timeline page"
                                : "Mở giai đoạn này trên trang lịch trình"
                            }
                            className={roundActionClass}
                          >
                            <CalendarDays className="h-4.5 w-4.5" />
                          </Link>
                          <span className={roundTooltipClass}>
                            {pickText(locale, pageContent.rules.openRoundOnTimelineLabel)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col items-start gap-3">
                    <span className="inline-flex items-center gap-2 text-sm font-medium tabular-nums theme-accent">
                      <CalendarDays className="h-4 w-4" />
                      {roundWindow
                        ? formatDateRangeLabel(locale, roundWindow.startDate, roundWindow.endDate, roundWindow.startTime, roundWindow.endTime)
                        : pickText(locale, round.duration)}
                    </span>
                    <span className="inline-flex items-center gap-2 text-sm font-medium leading-6 theme-text-body">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      {pickText(locale, round.focus)}
                    </span>
                  </div>

                  <div className="mt-6 border-t theme-border pt-5">
                    <p className="text-sm leading-8 theme-text-body">{pickText(locale, round.description)}</p>

                    <div className="mt-5">
                      <p className="text-base font-semibold theme-eyebrow">
                        {pickText(locale, pageContent.rules.specificRoundRulesLabel)}
                      </p>
                      {round.id === "01" || round.id === "02" ? (
                        <div className="mt-5">
                          <RichRulesText
                            body={
                              pickText(
                                locale,
                                round.specificRulesRichText ?? {
                                  en: joinLocalizedRules("en", round.specificRules),
                                  vi: joinLocalizedRules("vi", round.specificRules),
                                },
                              )
                            }
                          />
                        </div>
                      ) : round.id === "03" ? (
                        <div className="mt-5 space-y-6">
                          <div>
                            <p className="theme-heading text-lg font-semibold theme-text-strong">
                              {locale === "en" ? "Emerging round" : "Bảng Ươm mầm"}
                            </p>
                            <div className="mt-3">
                              <RichRulesText
                                body={
                                  pickText(locale, round.round3EmergingRules ?? {
                                    en: round.specificRules.map((item) => item.en).join("\n"),
                                    vi: round.specificRules.map((item) => item.vi).join("\n"),
                                  })
                                }
                              />
                            </div>
                          </div>
                          <div className="border-t theme-border" />
                          <div>
                            <p className="theme-heading text-lg font-semibold theme-text-strong">
                              {locale === "en" ? "Final" : "Chung kết"}
                            </p>
                            <div className="mt-3">
                              <RichRulesText
                                body={
                                  pickText(locale, round.round3FinalRules ?? {
                                    en: round.specificRules.map((item) => item.en).join("\n"),
                                    vi: round.specificRules.map((item) => item.vi).join("\n"),
                                  })
                                }
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-7 theme-text-body">
                          {round.specificRules.map((note) => (
                            <li key={note.en}>{pickText(locale, note)}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-5">
                  <Surface className="p-5">
                    <h3 className="text-base font-semibold theme-eyebrow">
                      {pickText(locale, pageContent.rules.roundNotesLabel)}
                    </h3>
                    <ul className="mt-3 space-y-3">
                      {round.roundNotes.map((note) => (
                        <li key={note.en} className="border-t theme-border pt-3 text-sm leading-7 theme-text-body">
                          {pickText(locale, note)}
                        </li>
                      ))}
                    </ul>
                  </Surface>
                  <Surface className="p-5">
                    <div>
                      <p className="text-base font-semibold theme-eyebrow">
                        {locale === "en" ? "Download files" : "Tải tệp cần thiết"}
                      </p>
                      <div className="mt-3 space-y-3 border-t theme-border pt-3">
                        <RoundDownloadCard
                          kind="rubric"
                          title={pickText(locale, rubricDefinition.label)}
                          buttonLabel={pickText(locale, rubricDefinition.publicDownloadLabel)}
                          unavailableLabel={
                            locale === "en"
                              ? "Rubric PDF is not uploaded yet."
                              : "Chưa có file rubric PDF."
                          }
                          downloadUrl={rubricRecord?.downloadUrl}
                        />

                        {templateDefinition ? (
                          <RoundDownloadCard
                            kind="template"
                            title={pickText(locale, templateDefinition.label)}
                            buttonLabel={pickText(locale, templateDefinition.publicDownloadLabel)}
                            unavailableLabel={
                              locale === "en"
                                ? "Report template is not uploaded yet."
                                : "Chưa có file mẫu báo cáo."
                            }
                            downloadUrl={templateRecord?.downloadUrl}
                          />
                        ) : null}
                      </div>
                    </div>
                  </Surface>
                </div>
              </div>
            </section>
          );
        })}
      </section>
    </div>
  );
}
