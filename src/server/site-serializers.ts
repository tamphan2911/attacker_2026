import {
  CompetitionStage,
  LeadershipTransferStatus,
  TeamFinalOutcome,
  Round1TeamLockRequestStatus,
  Round1TestBankType,
  TeamInvitationStatus,
  TeamRound1LockStatus,
  TeamSubmissionResourceSource,
  UserRole,
  type Account,
  type NewsPost as PrismaNewsPost,
  type Round1Submission,
  type Round1TeamLockRequest,
  type Round1TestBank,
  type Team,
  type TeamInvitation,
  type TeamMember,
  type TeamSubmission,
  type User,
  type LeadershipTransferRequest,
  ForumThreadCategory,
  ForumThreadStatus,
  type ForumReply,
  type ForumThread,
} from "@prisma/client";

import { normalizeClassYearForRole } from "@/lib/class-year";
import type {
  ForumAuthor,
  ForumReply as AppForumReply,
  ForumThread as AppForumThread,
  Round1Question,
  Round1Submission as AppRound1Submission,
  Round1TeamLockRequest as AppRound1TeamLockRequest,
  Round1TestBank as AppRound1TestBank,
  TeamInvitation as AppTeamInvitation,
  NewsPost as AppNewsPost,
  PublicUserProfile as AppPublicUserProfile,
  TeamProfile,
  TeamSubmission as AppTeamSubmission,
  UserProfile,
  LeadershipTransferRequest as AppLeadershipTransferRequest,
} from "@/types/site";
import { normalizeRound1QuestionsForApp, ROUND1_ESSAY_WORD_LIMIT } from "@/lib/round1";

type UserWithAccounts = User & {
  accounts?: Pick<Account, "provider">[];
};

type TeamWithMembers = Team & {
  members: Pick<TeamMember, "userId">[];
};

function mapUserRole(role: UserRole): UserProfile["role"] {
  switch (role) {
    case UserRole.ADMIN:
      return "admin";
    case UserRole.MODERATOR:
      return "moderator";
    case UserRole.SUPPORTER:
      return "supporter";
    case UserRole.JUDGE:
      return "judge";
    case UserRole.STUDENT:
    default:
      return "student";
  }
}

function mapStage(stage: CompetitionStage): TeamProfile["stage"] {
  switch (stage) {
    case CompetitionStage.ROUND_2:
      return "round-2";
    case CompetitionStage.ROUND_3:
      return "round-3";
    case CompetitionStage.ROUND_1:
    default:
      return "round-1";
  }
}

function mapTeamLockStatus(status: TeamRound1LockStatus): TeamProfile["round1LockStatus"] {
  switch (status) {
    case TeamRound1LockStatus.PENDING:
      return "pending";
    case TeamRound1LockStatus.LOCKED:
      return "locked";
    case TeamRound1LockStatus.DECLINED:
      return "declined";
    case TeamRound1LockStatus.OPEN:
    default:
      return "open";
  }
}

export function mapTeamFinalOutcome(status: TeamFinalOutcome | null): TeamProfile["finalOutcome"] {
  switch (status) {
    case TeamFinalOutcome.CHAMPION:
      return "champion";
    case TeamFinalOutcome.RUNNER_UP:
      return "runner-up";
    case TeamFinalOutcome.THIRD_PLACE:
      return "third-place";
    case TeamFinalOutcome.FOURTH_PLACE:
      return "fourth-place";
    case TeamFinalOutcome.EMERGING_TEAM:
      return "emerging-team";
    default:
      return undefined;
  }
}

function mapInvitationStatus(status: TeamInvitationStatus): AppTeamInvitation["status"] {
  switch (status) {
    case TeamInvitationStatus.ACCEPTED:
      return "accepted";
    case TeamInvitationStatus.DECLINED:
      return "declined";
    case TeamInvitationStatus.EXPIRED:
      return "expired";
    case TeamInvitationStatus.PENDING:
    default:
      return "pending";
  }
}

function mapLeadershipStatus(status: LeadershipTransferStatus): AppLeadershipTransferRequest["status"] {
  switch (status) {
    case LeadershipTransferStatus.ACCEPTED:
      return "accepted";
    case LeadershipTransferStatus.DECLINED:
      return "declined";
    case LeadershipTransferStatus.CANCELLED:
      return "cancelled";
    case LeadershipTransferStatus.PENDING:
    default:
      return "pending";
  }
}

function mapRound1LockRequestStatus(
  status: Round1TeamLockRequestStatus,
): AppRound1TeamLockRequest["status"] {
  switch (status) {
    case Round1TeamLockRequestStatus.ACCEPTED:
      return "accepted";
    case Round1TeamLockRequestStatus.DECLINED:
      return "declined";
    case Round1TeamLockRequestStatus.CANCELLED:
      return "cancelled";
    case Round1TeamLockRequestStatus.PENDING:
    default:
      return "pending";
  }
}

function mapSubmissionSource(
  source: TeamSubmissionResourceSource,
): AppTeamSubmission["resourceSource"] {
  return source === TeamSubmissionResourceSource.UPLOAD ? "upload" : "external";
}

function mapBankType(type: Round1TestBankType): AppRound1TestBank["bankType"] {
  return type === Round1TestBankType.ESSAY ? "essay" : "objective";
}

function mapRound1WordLimit(type: Round1TestBankType, wordLimit: number | null) {
  return type === Round1TestBankType.ESSAY ? ROUND1_ESSAY_WORD_LIMIT : wordLimit ?? undefined;
}

function mapForumCategory(category: ForumThreadCategory): AppForumThread["category"] {
  switch (category) {
    case ForumThreadCategory.TEAM_LOOKING_FOR_MEMBERS:
      return "team-looking-for-members";
    case ForumThreadCategory.GENERAL_DISCUSSION:
      return "general-discussion";
    case ForumThreadCategory.LOOKING_FOR_TEAM:
    default:
      return "looking-for-team";
  }
}

function mapForumStatus(status: ForumThreadStatus): AppForumThread["status"] {
  return status === ForumThreadStatus.CLOSED ? "closed" : "open";
}

export function serializeUser(user: UserWithAccounts): UserProfile {
  const providerSet = new Set<"email" | "google">();

  if (user.passwordHash) {
    providerSet.add("email");
  }

  for (const account of user.accounts ?? []) {
    if (account.provider === "google") {
      providerSet.add("google");
    }
  }

  return {
    id: user.id,
    loginId: user.loginId,
    name: user.name,
    email: user.email,
    emailVerified: Boolean(user.emailVerifiedAt),
    role: mapUserRole(user.role),
    judgeProfileId: user.judgeProfileId ?? undefined,
    supporterReferralCode: user.supporterReferralCode ?? undefined,
    referredByCode: user.referredByCode ?? undefined,
    referredBySupporterId: user.referredBySupporterId ?? undefined,
    studentId: user.studentId ?? "",
    phoneNumber: user.phoneNumber ?? "",
    university: user.university,
    major: user.major,
    classYear: normalizeClassYearForRole(user.classYear, mapUserRole(user.role)),
    bio: user.bio,
    avatarTone: user.avatarTone,
    avatarImageSrc: user.avatarImageSrc ?? undefined,
    providers: Array.from(providerSet),
  };
}

export function serializePublicUserProfile(
  user: Pick<
    User,
    "id" | "name" | "role" | "university" | "major" | "classYear" | "bio" | "avatarTone" | "avatarImageSrc"
  >,
): AppPublicUserProfile {
  return {
    id: user.id,
    name: user.name,
    role: mapUserRole(user.role),
    university: user.university,
    major: user.major,
    classYear: normalizeClassYearForRole(user.classYear, mapUserRole(user.role)),
    bio: user.bio,
    avatarTone: user.avatarTone,
    avatarImageSrc: user.avatarImageSrc ?? undefined,
  };
}

function serializeForumAuthor(
  user: Pick<User, "id" | "name" | "role" | "university" | "avatarTone" | "avatarImageSrc">,
): ForumAuthor {
  return {
    id: user.id,
    name: user.name,
    role: mapUserRole(user.role),
    university: user.university,
    avatarTone: user.avatarTone,
    avatarImageSrc: user.avatarImageSrc ?? undefined,
  };
}

export function serializeForumReply(
  reply: ForumReply & {
    author: Pick<User, "id" | "name" | "role" | "university" | "avatarTone" | "avatarImageSrc">;
  },
): AppForumReply {
  return {
    id: reply.id,
    threadId: reply.threadId,
    body: reply.deletedAt ? "" : reply.body,
    createdAt: reply.createdAt.toISOString(),
    updatedAt: reply.updatedAt.toISOString(),
    editedAt: reply.editedAt?.toISOString(),
    editedByName: reply.editedByName ?? undefined,
    deletedAt: reply.deletedAt?.toISOString(),
    deletedByName: reply.deletedByName ?? undefined,
    author: serializeForumAuthor(reply.author),
  };
}

function getForumLastMessagePreview(
  reply: (ForumReply & {
    author: Pick<User, "id" | "name" | "role" | "university" | "avatarTone" | "avatarImageSrc">;
  }) | undefined,
  fallbackBody: string,
) {
  if (!reply) {
    return fallbackBody;
  }

  if (reply.deletedAt) {
    return "This reply has been deleted.";
  }

  return reply.body;
}

export function serializeForumThread(
  thread: ForumThread & {
    author: Pick<User, "id" | "name" | "role" | "university" | "avatarTone" | "avatarImageSrc">;
    replies?: Array<
      ForumReply & {
        author: Pick<User, "id" | "name" | "role" | "university" | "avatarTone" | "avatarImageSrc">;
      }
    >;
    _count?: {
      replies: number;
    };
  },
): AppForumThread {
  return {
    id: thread.id,
    slug: thread.slug,
    title: thread.title,
    summary: thread.summary,
    body: thread.body,
    category: mapForumCategory(thread.category),
    status: mapForumStatus(thread.status),
    university: thread.university,
    preferredRoles: JSON.parse(thread.preferredRoles || "[]") as string[],
    contactNote: thread.contactNote,
    createdAt: thread.createdAt.toISOString(),
    updatedAt: thread.updatedAt.toISOString(),
    lastActivityAt: thread.lastActivityAt.toISOString(),
    editedAt: thread.editedAt?.toISOString(),
    editedByName: thread.editedByName ?? undefined,
    replyCount: thread._count?.replies ?? thread.replies?.length ?? 0,
    lastMessagePreview: getForumLastMessagePreview(thread.replies?.[0], thread.body),
    lastMessageAt:
      thread.replies?.[0]?.deletedAt?.toISOString() ??
      thread.replies?.[0]?.editedAt?.toISOString() ??
      thread.replies?.[0]?.createdAt.toISOString() ??
      thread.createdAt.toISOString(),
    lastMessageAuthorName: thread.replies?.[0]?.deletedByName ?? thread.replies?.[0]?.author.name ?? thread.author.name,
    author: serializeForumAuthor(thread.author),
    replies: thread.replies?.map(serializeForumReply),
  };
}

export function serializeAdminTeam(team: TeamWithMembers): TeamProfile {
  return {
    ...serializeTeam(team),
    draftFinalOutcome: mapTeamFinalOutcome(team.finalOutcome),
    finalScore: team.finalScore ?? undefined,
    finalScoreUpdatedAt: team.finalScoreUpdatedAt?.toISOString(),
  };
}

export function serializeTeam(team: TeamWithMembers): TeamProfile {
  return {
    id: team.id,
    name: team.name,
    tag: team.tag,
    leaderId: team.leaderId,
    memberIds: team.members.map((member) => member.userId),
    stage: mapStage(team.stage),
    finalOutcome: team.finalOutcome === TeamFinalOutcome.EMERGING_TEAM ? "emerging-team" : undefined,
    round1LockStatus: mapTeamLockStatus(team.round1LockStatus),
    round1LockProtocolId: team.round1LockProtocolId ?? undefined,
    round1LockRequestedAt: team.round1LockRequestedAt?.toISOString(),
    round1LockedAt: team.round1LockedAt?.toISOString(),
    round1LockDeclinedAt: team.round1LockDeclinedAt?.toISOString(),
    round1LockDeclinedByUserId: team.round1LockDeclinedByUserId ?? undefined,
    avatarTone: team.avatarTone,
    avatarImageSrc: team.avatarImageSrc ?? undefined,
    track: team.track,
    bio: team.bio,
    createdAt: team.createdAt.toISOString(),
  };
}

export function serializeInvitation(invitation: TeamInvitation): AppTeamInvitation {
  return {
    id: invitation.id,
    teamId: invitation.teamId,
    fromUserId: invitation.fromUserId,
    toUserId: invitation.toUserId,
    createdAt: invitation.createdAt.toISOString(),
    status: mapInvitationStatus(invitation.status),
  };
}

export function serializeLeadershipTransferRequest(
  request: LeadershipTransferRequest,
): AppLeadershipTransferRequest {
  return {
    id: request.id,
    teamId: request.teamId,
    fromUserId: request.fromUserId,
    toUserId: request.toUserId,
    createdAt: request.createdAt.toISOString(),
    status: mapLeadershipStatus(request.status),
  };
}

export function serializeRound1LockRequest(
  request: Round1TeamLockRequest,
): AppRound1TeamLockRequest {
  return {
    id: request.id,
    protocolId: request.protocolId,
    teamId: request.teamId,
    fromUserId: request.fromUserId,
    toUserId: request.toUserId,
    createdAt: request.createdAt.toISOString(),
    respondedAt: request.respondedAt?.toISOString(),
    status: mapRound1LockRequestStatus(request.status),
  };
}

export function serializeRound1Submission(
  submission: Round1Submission & {
    judgeReviews?: Array<{
      judgeUserId: string;
      score: number | null;
      source?: "AI" | "HUMAN";
      scoredAt: Date | null;
      judgeUser: {
        name: string;
        loginId: string;
      };
    }>;
    aiEssayReview?: {
      score: number | null;
      status: "NOT_STARTED" | "SCORING" | "SCORED" | "FAILED" | "SKIPPED_HUMAN";
      model: string;
      scoredAt: Date | null;
    } | null;
  },
  options?: { revealEssayAndTotalScores?: boolean },
): AppRound1Submission {
  const revealEssayAndTotalScores = options?.revealEssayAndTotalScores ?? true;
  return {
    id: submission.id,
    bankId: submission.bankId,
    teamId: submission.teamId,
    userId: submission.userId,
    submittedAt: submission.submittedAt.toISOString(),
    isForfeited: submission.isForfeited,
    rightCount: submission.rightCount,
    wrongCount: submission.wrongCount,
    score: submission.score,
    objectiveScore: submission.objectiveScore,
    essayScore: revealEssayAndTotalScores ? submission.essayScore : null,
    totalScore: revealEssayAndTotalScores ? submission.totalScore : null,
    durationMinutes: submission.durationMinutes,
    judgeReviews: submission.judgeReviews?.map((review) => ({
      judgeUserId: review.judgeUserId,
      judgeName: review.judgeUser.name,
      judgeLoginId: review.judgeUser.loginId,
      score: review.score,
      source: review.source === "AI" ? "ai" : "human",
      scoredAt: review.scoredAt?.toISOString(),
    })),
    aiEssayReview:
      revealEssayAndTotalScores && submission.aiEssayReview
        ? {
            score: submission.aiEssayReview.score,
            status: submission.aiEssayReview.status.toLowerCase().replaceAll("_", "-") as NonNullable<AppRound1Submission["aiEssayReview"]>["status"],
            model: submission.aiEssayReview.model || undefined,
            scoredAt: submission.aiEssayReview.scoredAt?.toISOString(),
          }
        : undefined,
  };
}

export function serializeTeamSubmission(
  submission: TeamSubmission,
): AppTeamSubmission {
  return {
    id: submission.id,
    teamId: submission.teamId,
    round: submission.round === "ROUND_3" ? "round-3" : "round-2",
    version: submission.version,
    title: submission.title,
    summary: submission.summary,
    resourceSource: mapSubmissionSource(submission.resourceSource),
    resourceLabel: submission.resourceLabel,
    resourceUrl:
      submission.resourceSource === TeamSubmissionResourceSource.UPLOAD && submission.resourceStorageKey
        ? `/api/team-submissions/${submission.id}/file`
        : submission.resourceUrl ?? undefined,
    resourceStorageKey: submission.resourceStorageKey ?? undefined,
    resourceMimeType: submission.resourceMimeType ?? undefined,
    resourceSizeBytes: submission.resourceSizeBytes ?? undefined,
    submittedByUserId: submission.submittedByUserId,
    submittedAt: submission.submittedAt.toISOString(),
  };
}

export function serializeRound1TestBank(bank: Round1TestBank): AppRound1TestBank {
  const parsedQuestions = JSON.parse(bank.questions) as Round1Question[];

  return {
    id: bank.id,
    bankType: mapBankType(bank.bankType),
    title: {
      en: bank.titleEn,
      vi: bank.titleVi,
    },
    description: {
      en: bank.descriptionEn,
      vi: bank.descriptionVi,
    },
    status: bank.status.toLowerCase() as AppRound1TestBank["status"],
    questionPoolSize: bank.questionPoolSize,
    questionsPerAttempt: bank.questionsPerAttempt,
    shuffleQuestions: bank.shuffleQuestions,
    shuffleOptions: bank.shuffleOptions,
    durationMinutes: bank.durationMinutes,
    wordLimit: mapRound1WordLimit(bank.bankType, bank.wordLimit),
    fixedEssayPrompt: {
      en: bank.fixedEssayPromptEn,
      vi: bank.fixedEssayPromptVi,
    },
    publishedAt: bank.publishedAt?.toISOString() ?? bank.createdAt.toISOString(),
    questions: normalizeRound1QuestionsForApp(parsedQuestions),
  };
}

export function serializeRound1TestBankMetadata(
  bank: Omit<Round1TestBank, "questions">,
): AppRound1TestBank {
  return {
    id: bank.id,
    bankType: mapBankType(bank.bankType),
    title: {
      en: bank.titleEn,
      vi: bank.titleVi,
    },
    description: {
      en: bank.descriptionEn,
      vi: bank.descriptionVi,
    },
    status: bank.status.toLowerCase() as AppRound1TestBank["status"],
    questionPoolSize: bank.questionPoolSize,
    questionsPerAttempt: bank.questionsPerAttempt,
    shuffleQuestions: bank.shuffleQuestions,
    shuffleOptions: bank.shuffleOptions,
    durationMinutes: bank.durationMinutes,
    wordLimit: mapRound1WordLimit(bank.bankType, bank.wordLimit),
    fixedEssayPrompt: {
      en: bank.fixedEssayPromptEn,
      vi: bank.fixedEssayPromptVi,
    },
    publishedAt: bank.publishedAt?.toISOString() ?? bank.createdAt.toISOString(),
    questions: [],
  };
}

export function serializeNewsPost(post: PrismaNewsPost): AppNewsPost {
  return {
    slug: post.slug,
    category: {
      en: post.categoryEn,
      vi: post.categoryVi,
    },
    title: {
      en: post.titleEn,
      vi: post.titleVi,
    },
    excerpt: {
      en: post.excerptEn,
      vi: post.excerptVi,
    },
    author: post.author,
    publishedAt: post.publishedAt.toISOString().slice(0, 10),
    readTime: post.readTime,
    coverLabel: {
      en: post.coverLabelEn,
      vi: post.coverLabelVi,
    },
    coverImageSrc: post.coverImageSrc,
    coverImageAlt: {
      en: post.coverImageAltEn,
      vi: post.coverImageAltVi,
    },
    featuredImageSrc: post.featuredImageSrc || post.coverImageSrc,
    featuredImageAlt: {
      en: post.featuredImageAltEn || post.coverImageAltEn,
      vi: post.featuredImageAltVi || post.coverImageAltVi,
    },
    highlights: JSON.parse(post.highlights) as AppNewsPost["highlights"],
    content: JSON.parse(post.content) as AppNewsPost["content"],
    tags: JSON.parse(post.tags) as AppNewsPost["tags"],
  };
}
