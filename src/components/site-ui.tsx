import type { ReactNode } from "react";

import { initials } from "@/lib/site";

function cn(...values: Array<string | undefined | false>) {
  return values.filter(Boolean).join(" ");
}

export function BrandMark({
  showText = true,
  showIcon = true,
}: {
  showText?: boolean;
  showIcon?: boolean;
}) {
  return <BrandMarkInner showText={showText} showIcon={showIcon} variant="default" />;
}

export function BrandMarkInner({
  showText = true,
  showIcon = true,
  variant = "default",
}: {
  showText?: boolean;
  showIcon?: boolean;
  variant?: "default" | "header";
}) {
  return (
    <div className="flex items-center gap-3">
      {showIcon ? (
        <div className="flex h-11 w-11 items-center justify-center rounded-control bg-[var(--navy)] text-2xl font-extrabold italic text-white">
          A
        </div>
      ) : null}
      {showText ? (
        <div className="hidden min-w-0 sm:block">
          <p className="theme-heading theme-text-strong text-lg font-bold italic">
            ATTACKER <span className="theme-accent">2027</span>
          </p>
          {variant !== "header" ? (
            <p className="theme-text-soft text-sm">student fintech challenge</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function Surface({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("theme-panel rounded-panel border", className)}>
      {children}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  id,
  className,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  id?: string;
  className?: string;
}) {
  return (
    <div
      id={id}
      className={cn(
        "max-w-3xl space-y-3",
        align === "center" && "mx-auto text-center",
        className,
      )}
    >
      <p className="theme-eyebrow text-sm font-semibold">{eyebrow}</p>
      <h2 className="theme-heading theme-text-strong text-3xl font-bold leading-tight md:text-[2.5rem] md:leading-[1.16]">
        {title}
      </h2>
      {description ? <p className="theme-text-muted text-base leading-7">{description}</p> : null}
    </div>
  );
}

export function PageIntro({
  eyebrow,
  title,
  description,
  aside,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  aside?: ReactNode;
}) {
  return (
    <section className="theme-page-intro border-b pb-7 pt-2">
      <div className={cn("grid gap-6", Boolean(aside) && "lg:grid-cols-[minmax(0,1fr)_280px] lg:items-end")}>
        <SectionHeading eyebrow={eyebrow} title={title} description={description} />
        {aside ? <div>{aside}</div> : null}
      </div>
    </section>
  );
}

export function GradientAvatar({
  label,
  tone,
  imageSrc,
  className,
}: {
  label: string;
  tone: string;
  imageSrc?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "theme-avatar relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-lg text-sm font-semibold text-white",
        tone,
        className,
      )}
    >
      {imageSrc ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${imageSrc})` }}
        />
      ) : null}
      <span className={cn("relative z-10", imageSrc && "hidden")}>{initials(label)}</span>
    </div>
  );
}

export function InfoKicker({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "theme-kicker inline-flex items-center text-sm font-semibold",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusPill({
  children,
  tone = "default",
}: {
  children: ReactNode;
  tone?: "default" | "success" | "warning" | "info";
}) {
  return (
    <span
      className={cn(
        "inline-flex min-h-7 max-w-full items-center justify-center rounded-md border px-2.5 py-1 text-center text-xs font-medium",
        tone === "default" && "theme-chip",
        tone === "info" &&
          "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-400/30 dark:bg-blue-400/10 dark:text-blue-100",
        tone === "success" &&
          "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-100",
        tone === "warning" &&
          "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-100",
      )}
    >
      {children}
    </span>
  );
}
