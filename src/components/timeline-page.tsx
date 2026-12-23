"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CircleHelp,
  Clock3,
  Flag,
  FileBadge2,
  FileText,
  FileUp,
  Home,
  LayoutDashboard,
  Newspaper,
  Presentation,
  Route,
  ShieldCheck,
  Trophy,
  UserPlus,
  UserRound,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";

import { TEAM_MIN_MEMBERS } from "@/data/site-content";
import { useSiteState } from "@/components/providers/site-state-provider";
import { Surface } from "@/components/site-ui";
import {
  canTeamTakeRound1,
  isTeamCurrentlyCompetingRound,
  WEBSITE_ANNOUNCEMENT_TIMELINE_ID,
} from "@/lib/competition";
import { formatDateRangeLabel, pickText } from "@/lib/site";
import {
  compareTimelineDateRanges,
  getTimelineEndDateTime,
  getTimelineStartDateTime,
} from "@/lib/timeline-dates";
import type {
  CompetitionRoundKey,
  LocalizedText,
  TeamProfile,
  TimelineItem,
  UserRole,
} from "@/types/site";

const timelinePhaseMeta: Array<{
  phase: "general" | CompetitionRoundKey;
  anchor: string;
  icon: typeof Flag;
  ruleHref: string;
}> = [
  {
    phase: "general",
    anchor: "general-timeline",
    icon: Flag,
    ruleHref: "/rules#general-rules",
  },
  {
    phase: "round-1",
    anchor: "round-1-timeline",
    icon: ShieldCheck,
    ruleHref: "/rules#round-1-rules",
  },
  {
    phase: "round-2",
    anchor: "round-2-timeline",
    icon: Route,
    ruleHref: "/rules#round-2-rules",
  },
  {
    phase: "round-3",
    anchor: "round-3-timeline",
    icon: CalendarDays,
    ruleHref: "/rules#round-3-rules",
  },
];

function compareTimelineDisplayOrder(left: TimelineItem, right: TimelineItem) {
  if (left.id === WEBSITE_ANNOUNCEMENT_TIMELINE_ID) {
    return -1;
  }
  if (right.id === WEBSITE_ANNOUNCEMENT_TIMELINE_ID) {
    return 1;
  }

  return compareTimelineDateRanges(left, right);
}

type TimelineCardStatus = "finished" | "ongoing" | "upcoming" | "not-started";

interface TimelineActionLink {
  key: string;
  href?: string;
  label: LocalizedText;
  icon: LucideIcon;
  action?: "eligibility";
  disabled?: boolean;
  title?: LocalizedText;
}

function getTimelineItemKey(item: TimelineItem) {
  return item.id;
}

function getTimelineSupportLinkIcon(href: string, itemId: string): LucideIcon {
  if (href === "/") return Home;
  if (href === "/auth") return UserPlus;
  if (href === "/dashboard") return LayoutDashboard;
  if (href === "/round-1") return FileBadge2;
  if (href.startsWith("/rules")) return ShieldCheck;
  if (href === "/competition/faq") return CircleHelp;
  if (href === "/news") return Newspaper;
  if (href === "/competition/judges") return UsersRound;
  if (href === "/competition/round-1-results") return Trophy;
  if (href === "/competition/finalists") return Trophy;
  if (href === "/competition/final-results") return Trophy;
  if (href === "/competition/emerging-results") return Trophy;
  if (href === "/competition") {
    return itemId === "round-3-final-presentation" ? Presentation : Route;
  }

  if (href.includes("submission") || href.includes("report")) return FileText;

  return Route;
}

function buildTimelineActionLinks({
  item,
  currentUserRole,
  currentTeam,
  activeUserId,
  timelineItems,
  now,
  labels,
}: {
  item: TimelineItem;
  currentUserRole: UserRole;
  currentTeam?: TeamProfile;
  activeUserId: string;
  timelineItems: TimelineItem[];
  now: Date;
  labels: Pick<
    ReturnType<typeof useSiteState>["pageContent"]["timelinePage"],
    | "readResultUpdateLabel"
    | "finalistResultsLabel"
    | "emergingResultsLabel"
    | "round2SubmissionClosedTitle"
    | "finalReportClosedTitle"
    | "createAccountActionLabel"
  >;
}): TimelineActionLink[] {
  const actionLinks: TimelineActionLink[] = [];

  if (item.id === "registration-deadline-team-lock") {
    actionLinks.push({
      key: `${item.id}-create-account`,
      href: "/auth",
      label: labels.createAccountActionLabel,
      icon: UserRound,
    });
  }

  if (item.id === "round-2-top-5-announcement") {
    actionLinks.push({
      key: `${item.id}-finalists`,
      href: "/competition/finalists",
      label: labels.readResultUpdateLabel,
      icon: Presentation,
    });
  }

  if (item.id === "round-3-final-presentation") {
    actionLinks.push({
      key: `${item.id}-finalist-results`,
      href: "/competition/final-results",
      label: labels.finalistResultsLabel,
      icon: Presentation,
    });
  }

  for (const supportLink of item.supportLinks ?? []) {
    if (
      item.id === "round-1-top-50-announcement" &&
      (supportLink.href === "/news" || supportLink.href === "/competition/round-1-results")
    ) {
      actionLinks.push({
        key: `${item.id}-round-1-results`,
        href: "/competition/round-1-results",
        label: supportLink.label,
        icon: Presentation,
      });
      continue;
    }

    if (item.id === "registration-deadline-team-lock" && supportLink.href === "/rules#general-rules") {
      actionLinks.push({
        key: `${item.id}-eligibility`,
        label: supportLink.label,
        icon: ShieldCheck,
        action: "eligibility",
      });
      continue;
    }

    if (item.id === "registration-deadline-team-lock" && supportLink.href === "/auth") {
      continue;
    }

    if (item.id === "round-1-top-50-announcement" && supportLink.href === "/competition") {
      continue;
    }

    if (item.id === "round-1-individual-qualifier" && supportLink.href === "/round-1") {
      if (currentUserRole === "student" && currentTeam && canTeamTakeRound1(currentTeam, now, timelineItems)) {
        actionLinks.push({
          key: `${item.id}-${supportLink.href}`,
          href: supportLink.href,
          label: supportLink.label,
          icon: FileBadge2,
        });
      }
      continue;
    }

    if (item.id === "round-2-report-submission" && supportLink.href === "/dashboard") {
      if (
        currentUserRole === "student" &&
        currentTeam &&
        currentTeam.leaderId === activeUserId &&
        isTeamCurrentlyCompetingRound(currentTeam, "round-2")
      ) {
        const round2Closed = now.getTime() > getTimelineEndDateTime(item).getTime();
        actionLinks.push({
          key: `${item.id}-${supportLink.href}`,
          href: round2Closed ? undefined : "/dashboard#round-2-section",
          label: supportLink.label,
          icon: FileUp,
          disabled: round2Closed,
          title: round2Closed
            ? labels.round2SubmissionClosedTitle
            : undefined,
        });
      }
      continue;
    }

    if (item.id === "round-3-final-report-submission" && supportLink.href === "/dashboard") {
      if (
        currentUserRole === "student" &&
        currentTeam &&
        currentTeam.leaderId === activeUserId &&
        isTeamCurrentlyCompetingRound(currentTeam, "round-3")
      ) {
        const finalReportClosed = now.getTime() > getTimelineEndDateTime(item).getTime();
        actionLinks.push({
          key: `${item.id}-${supportLink.href}`,
          href: finalReportClosed ? undefined : "/dashboard#round-3-section",
          label: supportLink.label,
          icon: FileUp,
          disabled: finalReportClosed,
          title: finalReportClosed
            ? labels.finalReportClosedTitle
            : undefined,
        });
      }
      continue;
    }

    if (
      (item.id === "round-2-top-5-announcement" || item.id === "round-3-final-presentation") &&
      supportLink.href === "/news"
    ) {
      continue;
    }

    if (item.id === "round-3-final-presentation" && supportLink.href === "/competition") {
      continue;
    }

    if (item.id === "round-3-final-presentation" && supportLink.href === "/competition/judges") {
      continue;
    }

    actionLinks.push({
      key: `${item.id}-${supportLink.href}`,
      href:
        item.id === "round-2-top-5-announcement" && supportLink.href === "/news"
          ? "/competition/finalists"
          : supportLink.href,
      label: supportLink.label,
      icon: getTimelineSupportLinkIcon(supportLink.href, item.id),
    });
  }

  return actionLinks;
}

function formatLocalizedTemplate(template: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce(
    (current, [key, value]) => current.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

function formatCountdown(
  locale: "en" | "vi",
  distanceMs: number,
  nowLabel: LocalizedText,
  dayUnit: LocalizedText,
) {
  if (distanceMs <= 0) {
    return pickText(locale, nowLabel);
  }

  const totalSeconds = Math.floor(distanceMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const paddedHours = String(hours).padStart(2, "0");
  const paddedMinutes = String(minutes).padStart(2, "0");
  const paddedSeconds = String(seconds).padStart(2, "0");

  if (days > 0) {
    return `${days}${locale === "en" ? "" : " "}${pickText(locale, dayUnit)} ${paddedHours}:${paddedMinutes}:${paddedSeconds}`;
  }

  return `${paddedHours}:${paddedMinutes}:${paddedSeconds}`;
}

function getTimelineCardStatusClass(status: TimelineCardStatus) {
  switch (status) {
    case "ongoing":
      return "bg-emerald-50 text-emerald-800 dark:bg-emerald-300/10 dark:text-emerald-200";
    case "upcoming":
      return "bg-blue-50 text-blue-800 dark:bg-sky-300/10 dark:text-sky-200";
    case "finished":
    case "not-started":
      return "theme-panel-subtle theme-text-muted";
  }
}

function getTimelineCardStatusMeta(
  item: TimelineItem,
  now: Date,
  locale: "en" | "vi",
  nextUpcomingKey: string | null,
  labels: Pick<
    ReturnType<typeof useSiteState>["pageContent"]["timelinePage"],
    | "nowLabel"
    | "finishedLabel"
    | "ongoingLabel"
    | "startingSoonLabel"
    | "notStartedLabel"
    | "endsInPrefix"
    | "startsInPrefix"
    | "countdownDayUnit"
  >,
) {
  const key = getTimelineItemKey(item);
  const startAt = getTimelineStartDateTime(item);
  const endAt = getTimelineEndDateTime(item);

  if (now > endAt) {
    return {
      key,
      status: "finished" as const,
      label: pickText(locale, labels.finishedLabel),
      countdown: "",
      icon: CheckCircle2,
    };
  }

  if (now >= startAt && now <= endAt) {
    return {
      key,
      status: "ongoing" as const,
      label: pickText(locale, labels.ongoingLabel),
      countdown: `${pickText(locale, labels.endsInPrefix)} ${formatCountdown(locale, endAt.getTime() - now.getTime(), labels.nowLabel, labels.countdownDayUnit)}`,
      icon: Clock3,
    };
  }

  if (key === nextUpcomingKey) {
    return {
      key,
      status: "upcoming" as const,
      label: pickText(locale, labels.startingSoonLabel),
      countdown: `${pickText(locale, labels.startsInPrefix)} ${formatCountdown(locale, startAt.getTime() - now.getTime(), labels.nowLabel, labels.countdownDayUnit)}`,
      icon: Clock3,
    };
  }

  return {
    key,
    status: "not-started" as const,
    label: pickText(locale, labels.notStartedLabel),
    countdown: "",
    icon: CalendarDays,
  };
}

export function TimelinePage() {
  const { locale, timelineItems, currentUser, currentTeam, activeUserId, pageContent } = useSiteState();
  const timelineCopy = pageContent.timelinePage;
  const [now, setNow] = useState(() => new Date());
  const [eligibilityNotice, setEligibilityNotice] = useState<{
    tone: "success" | "warning";
    title: string;
    description: string;
    reasons: string[];
  } | null>(null);
  const visibleTimelineItems = timelineItems.filter(
    (item) => item.id !== "info-session-team-clinic" && item.id !== "registration-opens",
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const orderedTimelineItems = [...visibleTimelineItems].sort(compareTimelineDisplayOrder);

  const nextUpcomingItem = orderedTimelineItems.find((item) => getTimelineStartDateTime(item).getTime() > now.getTime());
  const nextUpcomingKey = nextUpcomingItem ? getTimelineItemKey(nextUpcomingItem) : null;
  const openEligibilityNotice = () => {
    if (!activeUserId) {
      setEligibilityNotice({
        tone: "warning",
        title: pickText(locale, timelineCopy.eligibilitySignInTitle),
        description: pickText(locale, timelineCopy.eligibilitySignInDescription),
        reasons: [pickText(locale, timelineCopy.eligibilitySignInReason)],
      });
      return;
    }

    if (currentUser.role !== "student") {
      setEligibilityNotice({
        tone: "warning",
        title: pickText(locale, timelineCopy.eligibilityWrongRoleTitle),
        description: pickText(locale, timelineCopy.eligibilityWrongRoleDescription),
        reasons: [pickText(locale, timelineCopy.eligibilityWrongRoleReason)],
      });
      return;
    }

    if (!currentTeam) {
      setEligibilityNotice({
        tone: "warning",
        title: pickText(locale, timelineCopy.eligibilityNoTeamTitle),
        description: pickText(locale, timelineCopy.eligibilityNoTeamDescription),
        reasons: [pickText(locale, timelineCopy.eligibilityNoTeamReason)],
      });
      return;
    }

    if (currentTeam.stage !== "round-1") {
      setEligibilityNotice({
        tone: "success",
        title: pickText(locale, timelineCopy.eligibilityAdvancedTitle),
        description: pickText(locale, timelineCopy.eligibilityAdvancedDescription),
        reasons: [],
      });
      return;
    }

    if (canTeamTakeRound1(currentTeam, now, timelineItems)) {
      setEligibilityNotice({
        tone: "success",
        title: pickText(locale, timelineCopy.eligibilityEligibleTitle),
        description: pickText(locale, timelineCopy.eligibilityEligibleDescription),
        reasons: [
          formatLocalizedTemplate(pickText(locale, timelineCopy.eligibilityMinMembersMetReason), {
            minMembers: TEAM_MIN_MEMBERS,
          }),
          pickText(locale, timelineCopy.eligibilityTeamLockCompletedReason),
          pickText(locale, timelineCopy.eligibilityRound1AvailableReason),
        ],
      });
      return;
    }

    const reasons: string[] = [];
    if (currentTeam.memberIds.length < TEAM_MIN_MEMBERS) {
      reasons.push(
        formatLocalizedTemplate(pickText(locale, timelineCopy.eligibilityMinMembersMissingReason), {
          minMembers: TEAM_MIN_MEMBERS,
          currentMembers: currentTeam.memberIds.length,
        }),
      );
    }
    if (currentTeam.round1LockStatus !== "locked") {
      reasons.push(pickText(locale, timelineCopy.eligibilityTeamLockMissingReason));
    }

    const round1Item = timelineItems.find((item) => item.id === "round-1-individual-qualifier");
    if (round1Item && now.getTime() > getTimelineEndDateTime(round1Item).getTime()) {
      reasons.push(pickText(locale, timelineCopy.eligibilityRound1ClosedReason));
    }

    setEligibilityNotice({
      tone: "warning",
      title: pickText(locale, timelineCopy.eligibilityNotReadyTitle),
      description: pickText(locale, timelineCopy.eligibilityNotReadyDescription),
      reasons: reasons.length
        ? reasons
        : [pickText(locale, timelineCopy.eligibilityRound1UnavailableReason)],
    });
  };
  const phaseSummaries = timelinePhaseMeta.map((phase) => {
    const copy =
      phase.phase === "general"
        ? pageContent.timelinePage.general
        : phase.phase === "round-1"
          ? pageContent.timelinePage.round1
          : phase.phase === "round-2"
            ? pageContent.timelinePage.round2
            : pageContent.timelinePage.round3;
    const items = [...visibleTimelineItems]
      .filter((item) => item.phase === phase.phase)
      .sort(compareTimelineDisplayOrder);

    return {
      ...phase,
      ...copy,
      items,
      startDate: items[0]?.startDate,
      endDate: items[items.length - 1]?.endDate,
      startTime: items[0]?.startTime,
      endTime: items[items.length - 1]?.endTime,
    };
  });

  return (
    <div className="space-y-12 md:space-y-16">
      <section className="space-y-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <h1 className="theme-heading theme-text-strong text-3xl font-semibold text-balance md:text-[2.85rem] md:leading-[1.15]">
            {pickText(locale, pageContent.timelinePage.diagramEyebrow)}
          </h1>
          <p className="max-w-xl text-sm leading-7 theme-text-muted">
            {pickText(locale, pageContent.timelinePage.diagramHint)}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {phaseSummaries.map((phase) => (
            <Link
              key={phase.phase}
              href={`#${phase.anchor}`}
              className="group flex flex-col border-t-2 border-[var(--brand)] py-4"
            >
              <span className="text-sm font-semibold theme-eyebrow">
                {pickText(locale, phase.eyebrow)}
              </span>
              <span className="mt-2 text-lg font-semibold leading-7 theme-text-strong">
                {pickText(locale, phase.title)}
              </span>
              <span className="mt-2 mb-4 text-sm leading-6 tabular-nums theme-text-muted">
                {phase.startDate && phase.endDate
                  ? formatDateRangeLabel(locale, phase.startDate, phase.endDate, phase.startTime, phase.endTime)
                  : pickText(locale, pageContent.timelinePage.scheduleToBeUpdated)}
              </span>
              <span className="mt-auto inline-flex items-center gap-2 text-sm font-semibold theme-accent underline-offset-4 group-hover:underline">
                {pickText(locale, pageContent.timelinePage.openDetailLabel)}
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-10">
        {phaseSummaries.map((phase) => {
          const Icon = phase.icon;
          const items = phase.items;
          const round3ReportItems = items.filter((item) =>
            item.id === "round-3-final-report-submission" ||
            item.id === "round-3-emerging-awards-announcement"
          );
          const round3PresentationItems = items.filter((item) => item.id === "round-3-final-presentation");

          const renderTimelineCard = (item: TimelineItem) => {
            const statusMeta = getTimelineCardStatusMeta(item, now, locale, nextUpcomingKey, pageContent.timelinePage);
            const StatusIcon = statusMeta.icon;
            const itemTitle =
              item.id === "registration-deadline-team-lock"
                ? pickText(locale, pageContent.timelinePage.registrationTeamLockTitle)
                : pickText(locale, item.title);
            const actionLinks = buildTimelineActionLinks({
              item,
              currentUserRole: currentUser.role,
              currentTeam,
              activeUserId,
              timelineItems,
              now,
              labels: pageContent.timelinePage,
            });

            return (
              <Surface key={item.id} className="theme-timeline-card p-5 md:p-6">
                <div className="flex flex-col items-start justify-between gap-3 md:flex-row">
                  <h3 className="theme-heading text-xl font-semibold theme-text-strong">
                    {itemTitle}
                  </h3>
                  <span
                    className={`inline-flex shrink-0 flex-col items-start rounded-md px-3 py-2 text-left ${getTimelineCardStatusClass(statusMeta.status)}`}
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-semibold">
                      <StatusIcon className="h-3.5 w-3.5" />
                      {statusMeta.label}
                    </span>
                    {statusMeta.countdown ? (
                      <span className="mt-1 text-xs font-medium leading-5 tabular-nums">
                        {statusMeta.countdown}
                      </span>
                    ) : null}
                  </span>
                </div>

                <dl className="mt-4 grid gap-4 border-t theme-border pt-4 md:grid-cols-3">
                  <div>
                    <dt className="text-sm font-semibold theme-eyebrow">
                      {pickText(locale, pageContent.timelinePage.timeLabel)}
                    </dt>
                    <dd className="mt-1 text-sm leading-6 tabular-nums theme-text-body">
                      {formatDateRangeLabel(locale, item.startDate, item.endDate, item.startTime, item.endTime)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-semibold theme-eyebrow">
                      {pickText(locale, pageContent.timelinePage.placeLabel)}
                    </dt>
                    <dd className="mt-1 text-sm leading-6 theme-text-body">{pickText(locale, item.location)}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-semibold theme-eyebrow">
                      {pickText(locale, pageContent.timelinePage.methodLabel)}
                    </dt>
                    <dd className="mt-1 text-sm leading-6 theme-text-body">{pickText(locale, item.method)}</dd>
                  </div>
                </dl>

                {actionLinks.length ? (
                  <div className="mt-4 flex flex-wrap gap-3">
                    {actionLinks.map((actionLink) =>
                      actionLink.action === "eligibility" ? (
                        <button
                          key={actionLink.key}
                          type="button"
                          onClick={openEligibilityNotice}
                          className="theme-timeline-link theme-timeline-link--accent inline-flex items-center gap-2 min-h-11 rounded-md border px-4 py-2 text-sm font-medium leading-5 [font-family:inherit] transition-colors"
                        >
                          <actionLink.icon className="h-3.5 w-3.5" />
                          {pickText(locale, actionLink.label)}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      ) : actionLink.disabled ? (
                        <button
                          key={actionLink.key}
                          type="button"
                          disabled
                          title={actionLink.title ? pickText(locale, actionLink.title) : undefined}
                          className="theme-timeline-link theme-timeline-link--accent inline-flex items-center gap-2 min-h-11 rounded-md border px-4 py-2 text-sm font-medium leading-5 [font-family:inherit] cursor-not-allowed opacity-75"
                        >
                          <actionLink.icon className="h-3.5 w-3.5" />
                          {pickText(locale, actionLink.label)}
                        </button>
                      ) : (
                        <Link
                          key={actionLink.key}
                          href={actionLink.href ?? "#"}
                          title={actionLink.title ? pickText(locale, actionLink.title) : undefined}
                          className="theme-timeline-link theme-timeline-link--accent inline-flex items-center gap-2 min-h-11 rounded-md border px-4 py-2 text-sm font-medium leading-5 [font-family:inherit] transition-colors"
                        >
                          <actionLink.icon className="h-3.5 w-3.5" />
                          {pickText(locale, actionLink.label)}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      ),
                    )}
                  </div>
                ) : null}
              </Surface>
            );
          };

          return (
            <section
              key={phase.phase}
              id={phase.anchor}
              className="scroll-mt-36 border-t theme-border pt-8"
            >
              {phase.phase === "round-3" ? (
                <div className="space-y-8">
                  <div className="grid gap-6 xl:grid-cols-[290px_minmax(0,1fr)] xl:items-start">
                    <div className="space-y-4">
                      <Icon aria-hidden="true" className="h-6 w-6 theme-accent" />

                      <div>
                        <p className="text-sm font-semibold theme-eyebrow">
                          {pickText(locale, phase.eyebrow)}
                        </p>
                        <h2 className="theme-heading mt-3 text-2xl font-semibold theme-text-strong md:text-[2.25rem] md:leading-[1.08]">
                          {pickText(locale, phase.title)}
                        </h2>
                        <p className="mt-4 text-sm leading-8 theme-text-muted">
                          {pickText(locale, phase.description)}
                        </p>
                      </div>

                      <Link
                        href={phase.ruleHref}
                        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold theme-accent underline-offset-4 hover:underline"
                      >
                        {pickText(locale, pageContent.timelinePage.openRuleBlockLabel)}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-4">
                        {round3ReportItems.map(renderTimelineCard)}
                      </div>
                    </div>
                  </div>

                  <div className="border-t theme-border" />

                  <div className="grid gap-6 xl:grid-cols-[290px_minmax(0,1fr)] xl:items-start">
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm font-semibold theme-eyebrow">
                          {pickText(locale, pageContent.timelinePage.round3Presentation.eyebrow)}
                        </p>
                        <h2 className="theme-heading mt-3 text-2xl font-semibold theme-text-strong md:text-[2.25rem] md:leading-[1.08]">
                          {pickText(locale, pageContent.timelinePage.round3Presentation.title)}
                        </h2>
                        <p className="mt-4 text-sm leading-8 theme-text-muted">
                          {pickText(locale, pageContent.timelinePage.round3Presentation.description)}
                        </p>
                      </div>

                      <Link
                        href={phase.ruleHref}
                        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold theme-accent underline-offset-4 hover:underline"
                      >
                        {pickText(locale, pageContent.timelinePage.openRuleBlockLabel)}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-4">
                        {round3PresentationItems.map(renderTimelineCard)}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid gap-6 xl:grid-cols-[290px_minmax(0,1fr)] xl:items-start">
                  <div className="space-y-4 xl:sticky xl:top-32 xl:self-start">
                    <Icon aria-hidden="true" className="h-6 w-6 theme-accent" />

                    <div>
                      <p className="text-sm font-semibold theme-eyebrow">
                        {pickText(locale, phase.eyebrow)}
                      </p>
                      <h2 className="theme-heading mt-3 text-2xl font-semibold theme-text-strong md:text-[2.25rem] md:leading-[1.08]">
                        {pickText(locale, phase.title)}
                      </h2>
                      <p className="mt-4 text-sm leading-8 theme-text-muted">
                        {pickText(locale, phase.description)}
                      </p>
                    </div>

                    <Link
                      href={phase.ruleHref}
                      className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold theme-accent underline-offset-4 hover:underline"
                    >
                      {pickText(locale, pageContent.timelinePage.openRuleBlockLabel)}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>

                  <div className="space-y-4">
                    {items.map(renderTimelineCard)}
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </section>

      {eligibilityNotice ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="timeline-eligibility-title"
        >
          <div className="theme-panel w-full max-w-xl overflow-hidden rounded-lg border theme-border">
            <div className="flex items-start justify-between gap-4 border-b theme-border px-5 py-5 md:px-6">
              <div>
                <p
                  className={`text-sm font-semibold ${
                    eligibilityNotice.tone === "success"
                      ? "text-emerald-700 dark:text-emerald-200"
                      : "text-amber-700 dark:text-amber-200"
                  }`}
                >
                  {pickText(locale, pageContent.timelinePage.eligibilityCheckLabel)}
                </p>
                <h2 id="timeline-eligibility-title" className="mt-2 theme-heading text-2xl font-semibold theme-text-strong">
                  {eligibilityNotice.title}
                </h2>
                <p className="mt-2 text-sm leading-7 theme-text-muted">{eligibilityNotice.description}</p>
              </div>
              <button
                type="button"
                onClick={() => setEligibilityNotice(null)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border theme-border theme-panel-subtle theme-text-soft transition hover:bg-white/75 dark:hover:bg-white/8"
                aria-label={pickText(locale, pageContent.timelinePage.closeEligibilityMessageLabel)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {eligibilityNotice.reasons.length > 0 ? (
              <div className="px-5 py-5 md:px-6">
                <div
                  className={`rounded-md border px-4 py-4 ${
                    eligibilityNotice.tone === "success"
                      ? "border-emerald-400/28 bg-emerald-400/12"
                      : "border-amber-400/35 bg-amber-400/12"
                  }`}
                >
                  <div className="space-y-3">
                    {eligibilityNotice.reasons.map((reason) => (
                      <div key={reason} className="flex items-start gap-3 text-sm leading-7 theme-text-body">
                        <span
                          className={`mt-2 h-2 w-2 shrink-0 rounded-full ${
                            eligibilityNotice.tone === "success" ? "bg-emerald-500" : "bg-amber-500"
                          }`}
                        />
                        <span>{reason}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            <div className="flex justify-end px-5 pb-5 md:px-6">
              <button
                type="button"
                onClick={() => setEligibilityNotice(null)}
                className="theme-button-primary inline-flex items-center justify-center rounded-md px-5 py-3 text-sm font-semibold"
              >
                {pickText(locale, pageContent.timelinePage.gotItLabel)}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
