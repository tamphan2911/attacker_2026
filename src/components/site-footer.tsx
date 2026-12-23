"use client";

import Image from "next/image";
import Link from "next/link";
import { CalendarRange, Mail, PhoneCall } from "lucide-react";

import { navItems } from "@/data/site-content";
import { pickText } from "@/lib/site";
import { useSiteState } from "@/components/providers/site-state-provider";

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M13.5 21v-7h2.35l.4-3h-2.75V9.19c0-.87.24-1.46 1.49-1.46H16.5V5.05c-.26-.03-1.15-.11-2.19-.11-2.17 0-3.66 1.32-3.66 3.75V11H8.2v3h2.45v7h2.85Z" />
    </svg>
  );
}

function FooterBrand({
  locale,
  logoImage,
  title,
  subtitle,
}: {
  locale: "en" | "vi";
  logoImage: string;
  title: { en: string; vi: string };
  subtitle: { en: string; vi: string };
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md">
        <Image
          src={logoImage}
          alt=""
          fill
          sizes="44px"
          unoptimized={logoImage.startsWith("/api/content-images/")}
          className="object-contain"
        />
      </div>
      <div className="min-w-0">
        <p className="theme-text-strong text-lg font-bold tracking-tight">
          {pickText(locale, title)}
        </p>
        <p className="text-sm theme-text-soft">{pickText(locale, subtitle)}</p>
      </div>
    </div>
  );
}

export function SiteFooter() {
  const { locale, pageContent } = useSiteState();
  const footer = pageContent.footer;
  const contact = pageContent.contact;
  const contactLinkClass = "inline-flex items-start gap-2.5 underline-offset-4 hover:underline [&>svg]:mt-0.5 [&>svg]:shrink-0";

  return (
    <footer className="theme-footer mt-6 border-t md:mt-12">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-10 md:px-8 md:pt-12">
        <div className="grid gap-9 sm:grid-cols-2 lg:grid-cols-[1.3fr_0.75fr_1fr_1fr]">
          <div className="space-y-4">
            <FooterBrand
              locale={locale}
              logoImage={footer.brandLogoImage}
              title={footer.brandTitle}
              subtitle={footer.brandSubtitle}
            />
            <p className="max-w-sm text-sm leading-6 theme-text-muted">
              {pickText(locale, footer.description)}
            </p>
            <Link href="/competition" className="theme-button-primary inline-flex rounded-md px-4 py-3 text-sm font-semibold transition-colors">
              {pickText(locale, footer.ctaLabel)}
            </Link>
          </div>

          <nav aria-label={pickText(locale, footer.navigateHeading)}>
            <h2 className="theme-text-strong mb-4 text-base font-semibold">
              {pickText(locale, footer.navigateHeading)}
            </h2>
            <div className="grid justify-items-start gap-3">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-sm theme-text-muted underline-offset-4 hover:underline"
                >
                  {pickText(locale, item.label)}
                </Link>
              ))}
            </div>
          </nav>

          <div>
            <h2 className="theme-text-strong mb-4 text-base font-semibold">
              {pickText(locale, footer.contactHeading)}
            </h2>
            <div className="grid justify-items-start gap-3 text-sm theme-text-muted [overflow-wrap:anywhere]">
              <a
                className={contactLinkClass}
                href={`mailto:${contact.officialEmailValue}`}
              >
                <Mail className="h-4 w-4 theme-accent" />
                <span>{contact.officialEmailValue}</span>
              </a>
              <a
                className={contactLinkClass}
                href={`tel:${contact.primaryHotlineValue}`}
              >
                <PhoneCall className="h-4 w-4 theme-accent" />
                <span>{contact.primaryHotlineValue}</span>
              </a>
              <a
                className={contactLinkClass}
                href={contact.attackerFacebookUrl}
                target="_blank"
                rel="noreferrer"
              >
                <FacebookIcon className="h-4 w-4 theme-accent" />
                <span>{pickText(locale, footer.attackerFacebookLabel)}</span>
              </a>
              <a
                className={contactLinkClass}
                href={contact.ftcFacebookUrl}
                target="_blank"
                rel="noreferrer"
              >
                <FacebookIcon className="h-4 w-4 theme-accent" />
                <span>{pickText(locale, footer.ftcFacebookLabel)}</span>
              </a>
            </div>
          </div>

          <div>
            <h2 className="theme-text-strong mb-4 text-base font-semibold">
              {pickText(locale, footer.snapshotHeading)}
            </h2>
            <dl className="space-y-3">
              {footer.snapshotItems.map((item, index) => (
                <div
                  key={`${index}-${pickText(locale, item.label)}`}
                  className="theme-border border-t pt-3 first:border-0 first:pt-0"
                >
                  <dt className="text-sm font-medium theme-text-strong">
                    {pickText(locale, item.label)}
                  </dt>
                  <dd className="mt-1 text-sm leading-6 theme-text-muted">
                    {pickText(locale, item.value)}
                  </dd>
                </div>
              ))}
            </dl>
            <Link
              href="/competition/timeline"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold theme-accent underline-offset-4 hover:underline"
            >
              <CalendarRange className="h-4 w-4" />
              {pickText(locale, footer.timelineLinkLabel)}
            </Link>
          </div>
        </div>

        <div className="mt-9 border-t theme-border pt-5 text-sm theme-text-soft">
          <p>{pickText(locale, footer.copyright)}</p>
        </div>
      </div>
    </footer>
  );
}
