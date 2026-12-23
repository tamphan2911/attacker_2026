"use client";

import Link from "next/link";
import { ArrowRight, CircleHelp, ExternalLink, Mail, MessageCircle, ShieldCheck, UsersRound } from "lucide-react";

import { pickText } from "@/lib/site";
import { useSiteState } from "@/components/providers/site-state-provider";
import { SectionHeading, Surface } from "@/components/site-ui";

const OLD_DEFAULT_FAQ_DESCRIPTIONS = new Set([
  "This matters especially for Round 1 eligibility, team-average scoring, and the rules around team switching.",
  "Điều này đặc biệt quan trọng với điều kiện vào Vòng 1, cơ chế điểm trung bình đội và các quy tắc chuyển đội.",
]);

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M13.5 21v-7h2.35l.4-3h-2.75V9.19c0-.87.24-1.46 1.49-1.46H16.5V5.05c-.26-.03-1.15-.11-2.19-.11-2.17 0-3.66 1.32-3.66 3.75V11H8.2v3h2.45v7h2.85Z" />
    </svg>
  );
}

export function FaqPage() {
  const { locale, pageContent } = useSiteState();
  const savedDescription = pickText(locale, pageContent.rules.faq.description);
  const description = OLD_DEFAULT_FAQ_DESCRIPTIONS.has(savedDescription)
    ? locale === "en"
      ? "If you have further questions, contact the organizer through the FTC Facebook page below or the official email listed here."
      : "Nếu bạn có câu hỏi khác, hãy liên hệ ban tổ chức qua Fanpage FTC bên dưới hoặc email chính thức được nêu trong khung bên dưới."
    : savedDescription;
  const faqTopics = pageContent.rules.faqTopics;
  const categorizedTopicIds = new Set(faqTopics.map((topic) => topic.id));
  const topicGroups = faqTopics
    .map((topic) => ({
      topic,
      items: pageContent.rules.faqItems.filter((item) => item.topicId === topic.id),
    }))
    .filter((group) => group.items.length > 0);
  const uncategorizedItems = pageContent.rules.faqItems.filter((item) => !categorizedTopicIds.has(item.topicId));
  const allGroups =
    uncategorizedItems.length > 0
      ? [
          ...topicGroups,
          {
            topic: {
              id: "uncategorized",
              title: { en: "Other questions", vi: "Câu hỏi khác" },
              description: {
                en: "Additional questions not assigned to a specific topic yet.",
                vi: "Các câu hỏi bổ sung chưa được gắn vào một chủ đề cụ thể.",
              },
            },
            items: uncategorizedItems,
          },
        ]
      : topicGroups;

  return (
    <div className="space-y-12">
      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="space-y-5">
          <SectionHeading
            eyebrow={pickText(locale, pageContent.rules.faq.eyebrow)}
            title={pickText(locale, pageContent.rules.faq.title)}
            description={description}
          />

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={pageContent.contact.ftcFacebookUrl}
              target="_blank"
              rel="noreferrer"
              className="theme-button-primary inline-flex h-12 items-center justify-center gap-2 rounded-control px-5 text-sm font-semibold"
            >
              <FacebookIcon className="h-4 w-4" />
              {pickText(locale, pageContent.contact.ftcFacebookLabel)}
              <ExternalLink className="h-4 w-4" />
            </a>
            <span
              className="theme-panel-subtle inline-flex min-h-12 w-fit max-w-full items-center gap-3 rounded-control border theme-border px-4 text-sm font-semibold theme-text-strong"
            >
              <Mail className="h-4 w-4 text-sky-500" />
              <span className="truncate">{pageContent.contact.officialEmailValue}</span>
            </span>
            <Link
              href="/messages?organizer=1"
              className="theme-button-secondary inline-flex min-h-12 items-center justify-center gap-2 border px-5 text-sm"
            >
              <MessageCircle className="h-4 w-4" />
              {locale === "en" ? "Message organizer" : "Nhắn ban tổ chức"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <Surface className="px-5 py-5">
          <p className="theme-accent text-sm font-semibold">
            {pickText(locale, pageContent.rules.faqQuickAnswersLabel)}
          </p>
          <div className="mt-5 space-y-3">
            {[
              {
                icon: <UsersRound className="h-4 w-4 shrink-0 theme-accent" />,
                label: pickText(locale, pageContent.rules.faqQuickAnswers[0]),
              },
              {
                icon: <ShieldCheck className="h-4 w-4 shrink-0 theme-accent" />,
                label: pickText(locale, pageContent.rules.faqQuickAnswers[1]),
              },
              {
                icon: <CircleHelp className="h-4 w-4 shrink-0 theme-accent" />,
                label: pickText(locale, pageContent.rules.faqQuickAnswers[2]),
              },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-start gap-3 border-t theme-border pt-3 text-sm theme-text-body"
              >
                {item.icon}
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </Surface>
      </section>


      <section className="space-y-12">
        {allGroups.map((group) => (
          <div key={group.topic.id} className="border-t-2 border-[var(--brand)] pt-5">
            <h2 className="theme-heading text-2xl font-semibold theme-text-strong">
              {pickText(locale, group.topic.title)}
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-7 theme-text-muted">
              {pickText(locale, group.topic.description)}
            </p>
            <dl className="mt-6 grid gap-x-12 gap-y-6 xl:grid-cols-2">
              {group.items.map((item, index) => (
                <div key={`${group.topic.id}-${index}-${item.question.en}`} className="border-t theme-border pt-5">
                  <dt className="text-lg font-semibold theme-text-strong">
                    {pickText(locale, item.question)}
                  </dt>
                  <dd className="mt-3 text-sm leading-7 theme-text-muted">
                    {pickText(locale, item.answer)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </section>
    </div>
  );
}
