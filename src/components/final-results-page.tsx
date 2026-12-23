"use client";

import { Crown, Medal, Star, Trophy, Users2 } from "lucide-react";
import Link from "next/link";

import { useSiteState } from "@/components/providers/site-state-provider";
import { GradientAvatar, StatusPill, Surface } from "@/components/site-ui";
import { getTeamsForFinalOutcome, isOwnPlacement, presentationVenue } from "@/lib/final-results";
import { formatDateRangeLabel, pickText } from "@/lib/site";
import type { TeamFinalOutcome, TeamProfile, UserProfile } from "@/types/site";

type FinalOutcomeMeta = {
  outcome: Exclude<TeamFinalOutcome, "emerging-team">;
  slots: number;
  icon: typeof Crown;
  tone: "warning" | "info" | "default" | "success";
};

const MEMBER_SLOT_COUNT = 5;

const outcomeMeta: FinalOutcomeMeta[] = [
  { outcome: "champion", slots: 1, icon: Crown, tone: "warning" },
  { outcome: "runner-up", slots: 1, icon: Trophy, tone: "info" },
  { outcome: "third-place", slots: 1, icon: Medal, tone: "default" },
  { outcome: "fourth-place", slots: 2, icon: Star, tone: "success" },
];

function getFinalOutcomeCopy(
  content: ReturnType<typeof useSiteState>["pageContent"]["finalResults"],
  outcome: FinalOutcomeMeta["outcome"],
) {
  if (outcome === "champion") {
    return content.champion;
  }

  if (outcome === "runner-up") {
    return content.runnerUp;
  }

  if (outcome === "third-place") {
    return content.thirdPlace;
  }

  return content.fourthPlace;
}

function getLeader(team: TeamProfile, users: UserProfile[]) {
  return users.find((user) => user.id === team.leaderId);
}

function getTeamMembers(team: TeamProfile, users: UserProfile[]) {
  return team.memberIds
    .map((memberId) => users.find((user) => user.id === memberId))
    .filter((member): member is UserProfile => Boolean(member))
    .slice(0, MEMBER_SLOT_COUNT);
}

function MemberCard({
  member,
  locale,
  content,
}: {
  member: UserProfile | null;
  locale: "en" | "vi";
  content: ReturnType<typeof useSiteState>["pageContent"]["finalResults"];
}) {
  if (!member) {
    return (
      <div className="min-w-0 border-t border-dashed theme-border py-3">
        <div className="flex items-center gap-3">
          <Users2 className="h-5 w-5 shrink-0 theme-text-soft" />
          <div className="min-w-0">
            <p className="text-sm font-semibold theme-text-strong">
              {pickText(locale, content.memberSlotLabel)}
            </p>
            <p className="mt-1 text-xs theme-text-soft">
              {pickText(locale, content.awaitingOfficialTeamLineup)}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0 border-t theme-border py-3 [overflow-wrap:anywhere]">
      <div className="flex items-center gap-3">
        <GradientAvatar
          label={member.name}
          tone={member.avatarTone}
          imageSrc={member.avatarImageSrc}
          className="h-10 w-10 shrink-0 rounded-md"
        />
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-5 theme-text-strong">{member.name}</p>
          <p className="mt-1 text-xs leading-5 theme-text-soft">{member.university}</p>
        </div>
      </div>
    </div>
  );
}

function PlaceCard({
  meta,
  team,
  users,
  locale,
  currentTeamId,
  featured = false,
  content,
}: {
  meta: FinalOutcomeMeta;
  team: TeamProfile | null;
  users: UserProfile[];
  locale: "en" | "vi";
  currentTeamId?: string;
  featured?: boolean;
  content: ReturnType<typeof useSiteState>["pageContent"]["finalResults"];
}) {
  const Icon = meta.icon;
  const isCurrentTeam = isOwnPlacement(team, currentTeamId);
  const copy = getFinalOutcomeCopy(content, meta.outcome);
  const leader = team ? getLeader(team, users) : undefined;
  const teamMembers = team ? getTeamMembers(team, users) : [];
  const memberSlots = team
    ? teamMembers
    : Array.from({ length: MEMBER_SLOT_COUNT }, () => null);
  const memberGridClass = meta.outcome === "fourth-place" ? "md:grid-cols-2" : "md:grid-cols-2 xl:grid-cols-5";

  return (
    <div
      className={`min-w-0 rounded-lg border theme-panel p-5 [overflow-wrap:anywhere] md:p-6 ${
        featured ? "lg:p-7" : ""
      } ${isCurrentTeam ? "ring-2 ring-[var(--brand)]" : ""}`}
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <Icon aria-hidden="true" className={`h-7 w-7 shrink-0 ${featured ? "text-amber-700 dark:text-amber-300" : "theme-accent"}`} />
              <div className="min-w-0">
                <p className="text-sm font-semibold theme-eyebrow">
                  {pickText(locale, copy.eyebrow)}
                </p>
                <h2 className={`theme-heading font-semibold theme-text-strong ${featured ? "text-[2rem]" : "text-[1.5rem]"}`}>
                  {pickText(locale, copy.title)}
                </h2>
              </div>
            </div>
            <p className="mt-4 text-sm leading-7 theme-text-muted">{pickText(locale, copy.description)}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={meta.tone}>
              {team ? `#${team.tag}` : pickText(locale, content.resultPendingLabel)}
            </StatusPill>
            {isCurrentTeam ? <StatusPill tone="info">{pickText(locale, content.yourTeamLabel)}</StatusPill> : null}
          </div>
        </div>

        <div className="border-t theme-border pt-5">
          <div className="flex items-start gap-4">
            <GradientAvatar
              label={team?.name ?? pickText(locale, copy.title)}
              tone={team?.avatarTone ?? "from-slate-500 via-slate-400 to-slate-300"}
              imageSrc={team?.avatarImageSrc}
              className={featured ? "h-16 w-16 shrink-0 rounded-lg" : "h-14 w-14 shrink-0 rounded-md"}
            />
            <div className="min-w-0">
              <h3 className={`theme-heading font-semibold theme-text-strong ${featured ? "text-[1.7rem]" : "text-[1.3rem]"}`}>
                {team ? team.name : pickText(locale, content.awaitingOfficialAnnouncement)}
              </h3>
              <p className="mt-2 text-sm leading-7 theme-text-body">
                {team
                  ? team.bio
                  : pickText(locale, content.awaitingOfficialAnnouncementBody)}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <StatusPill tone={meta.tone}>{pickText(locale, copy.title)}</StatusPill>
                {team ? (
                  <StatusPill>
                    {`${pickText(locale, content.keywordPrefix)} · ${team.track}`}
                  </StatusPill>
                ) : null}
                <StatusPill>
                  {leader?.name
                    ? `${pickText(locale, content.leaderPrefix)} · ${leader.name}`
                    : pickText(locale, content.leaderInfoPending)}
                </StatusPill>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center gap-2">
            <Users2 className="h-4 w-4 theme-accent" />
            <p className="text-sm font-semibold theme-eyebrow">
              {pickText(locale, content.teamMembersLabel)}
            </p>
          </div>
          <div className={`grid gap-3 ${memberGridClass}`}>
            {memberSlots.map((member, index) => (
              <MemberCard
                key={member?.id ?? `${meta.outcome}-member-${index}`}
                member={member}
                locale={locale}
                content={content}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function FinalResultsPage() {
  const { locale, teams, users, currentTeam, timelineItems, pageContent } = useSiteState();
  const finalPresentationItem = timelineItems.find((item) => item.id === "round-3-final-presentation");
  const editablePresentationDate = pickText(locale, pageContent.finalResults.presentationDateValue).trim();
  const presentationDateText =
    editablePresentationDate ||
    (finalPresentationItem
      ? formatDateRangeLabel(
          locale,
          finalPresentationItem.startDate,
          finalPresentationItem.endDate,
          finalPresentationItem.startTime,
          finalPresentationItem.endTime,
        )
      : pickText(locale, pageContent.finalResults.toBeAnnouncedLabel));
  const editablePresentationPlace = pickText(locale, pageContent.finalResults.presentationPlaceValue).trim();
  const presentationPlaceText =
    editablePresentationPlace ||
    (finalPresentationItem
      ? presentationVenue(pickText(locale, finalPresentationItem.location), pickText(locale, finalPresentationItem.method))
      : "") ||
    pickText(locale, pageContent.finalResults.toBeAnnouncedLabel);

  const championMeta = outcomeMeta.find((meta) => meta.outcome === "champion")!;
  const runnerUpMeta = outcomeMeta.find((meta) => meta.outcome === "runner-up")!;
  const thirdPlaceMeta = outcomeMeta.find((meta) => meta.outcome === "third-place")!;
  const fourthPlaceMeta = outcomeMeta.find((meta) => meta.outcome === "fourth-place")!;

  const championTeam = getTeamsForFinalOutcome(teams, "champion", 1)[0] ?? null;
  const runnerUpTeam = getTeamsForFinalOutcome(teams, "runner-up", 1)[0] ?? null;
  const thirdPlaceTeam = getTeamsForFinalOutcome(teams, "third-place", 1)[0] ?? null;
  const fourthPlaceTeams = getTeamsForFinalOutcome(teams, "fourth-place", fourthPlaceMeta.slots);
  const hasResults = championTeam || runnerUpTeam || thirdPlaceTeam || fourthPlaceTeams.length > 0;

  return (
    <div className="space-y-8 md:space-y-10">
      <header className="flex flex-col gap-6 border-b theme-border pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold theme-eyebrow">
            {pickText(locale, pageContent.finalResults.finalStandingsEyebrow)}
          </p>
          <h1 className="theme-heading mt-3 text-3xl font-semibold leading-tight theme-text-strong sm:text-[2.85rem]">
            {pickText(locale, pageContent.finalResults.finalStandingsTitle)}
          </h1>
        </div>
        <dl className="grid gap-5 sm:grid-cols-2 sm:gap-8">
          <div>
            <dt className="text-sm theme-text-muted">{pickText(locale, pageContent.finalResults.presentationDayLabel)}</dt>
            <dd className="mt-1 font-semibold tabular-nums theme-text-strong">{presentationDateText}</dd>
          </div>
          <div>
            <dt className="text-sm theme-text-muted">{pickText(locale, pageContent.finalResults.presentationPlaceLabel)}</dt>
            <dd className="mt-1 font-semibold theme-text-strong">{presentationPlaceText}</dd>
          </div>
        </dl>
      </header>

      {!hasResults ? (
        <Surface className="px-5 py-12 text-center md:py-16">
          <Trophy aria-hidden="true" className="theme-accent mx-auto mb-5 h-8 w-8" />
          <h2 className="theme-heading theme-text-strong text-2xl font-semibold">
            {pickText(locale, pageContent.finalResults.awaitingOfficialAnnouncement)}
          </h2>
          <p className="theme-text-muted mx-auto mt-3 max-w-lg leading-7">
            {locale === "en"
              ? "The 2027 standings will appear here once the organizers announce the results."
              : "Bảng xếp hạng mùa giải 2027 sẽ xuất hiện tại đây sau khi Ban Tổ chức công bố kết quả."}
          </p>
          <Link href="/organizer/seasons/2026" className="theme-accent mt-6 inline-block font-semibold hover:underline">
            {locale === "en" ? "See the 2026 winners" : "Xem kết quả mùa giải 2026"} →
          </Link>
        </Surface>
      ) : (
        <div className="space-y-5">
          <PlaceCard
            meta={championMeta}
            team={championTeam}
            users={users}
            locale={locale}
            currentTeamId={currentTeam?.id}
            featured
            content={pageContent.finalResults}
          />

          <PlaceCard
            meta={runnerUpMeta}
            team={runnerUpTeam}
            users={users}
            locale={locale}
            currentTeamId={currentTeam?.id}
            content={pageContent.finalResults}
          />

          <PlaceCard
            meta={thirdPlaceMeta}
            team={thirdPlaceTeam}
            users={users}
            locale={locale}
            currentTeamId={currentTeam?.id}
            content={pageContent.finalResults}
          />

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <fourthPlaceMeta.icon aria-hidden="true" className="h-6 w-6 theme-accent" />
              <div>
                <p className="text-sm font-semibold theme-eyebrow">
                  {pickText(locale, pageContent.finalResults.fourthPlace.eyebrow)}
                </p>
                <p className="theme-heading text-2xl font-semibold theme-text-strong">
                  {pickText(locale, pageContent.finalResults.fourthPlace.title)}
                </p>
              </div>
            </div>

            <div className="grid gap-5 xl:grid-cols-2">
              {Array.from({ length: fourthPlaceMeta.slots }, (_, index) => fourthPlaceTeams[index] ?? null).map((team, index) => (
                <PlaceCard
                  key={team?.id ?? `fourth-place-slot-${index}`}
                  meta={fourthPlaceMeta}
                  team={team}
                  users={users}
                  locale={locale}
                  currentTeamId={currentTeam?.id}
                  content={pageContent.finalResults}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
