"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  ChevronDown,
  Globe2,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  MoonStar,
  PhoneCall,
  SunMedium,
  UserRound,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";

import { pickText } from "@/lib/site";
import type { Locale, LocalizedText } from "@/types/site";
import { useSiteState } from "@/components/providers/site-state-provider";
import { GradientAvatar } from "@/components/site-ui";

function cn(...values: Array<string | undefined | false>) {
  return values.filter(Boolean).join(" ");
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M13.5 21v-7h2.35l.4-3h-2.75V9.19c0-.87.24-1.46 1.49-1.46H16.5V5.05c-.26-.03-1.15-.11-2.19-.11-2.17 0-3.66 1.32-3.66 3.75V11H8.2v3h2.45v7h2.85Z" />
    </svg>
  );
}

function HeaderBrandLogo({
  lightImageSrc,
  darkImageSrc,
  label,
}: {
  lightImageSrc: string;
  darkImageSrc: string;
  label: string;
}) {
  const lightImage = lightImageSrc || "/attacker-2027.svg";
  const darkImage = darkImageSrc || lightImage;

  return (
    <span className="relative block h-10 w-[10.75rem] max-w-[58vw] overflow-hidden sm:h-11 sm:w-[12rem] sm:max-w-none">
      <Image
        src={lightImage}
        alt={label}
        fill
        sizes="(min-width: 640px) 192px, 58vw"
        unoptimized={lightImage.startsWith("/api/content-images/")}
        className="object-contain dark:hidden"
      />
      <Image
        src={darkImage}
        alt={label}
        fill
        sizes="(min-width: 640px) 192px, 58vw"
        unoptimized={darkImage.startsWith("/api/content-images/")}
        className="hidden object-contain dark:block"
      />
    </span>
  );
}

function HeaderTooltip({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="group relative inline-flex">
      {children}
      <span aria-hidden="true" className="theme-header-tooltip pointer-events-none absolute left-1/2 top-full z-40 mt-3 -translate-x-1/2 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        {label}
      </span>
    </div>
  );
}

const primaryNavItems: Array<{
  href: string;
  label: LocalizedText;
  children?: Array<{ href: string; label: LocalizedText }>;
}> = [
  { href: "/", label: { en: "Home", vi: "Trang chủ" } },
  {
    href: "/competition",
    label: { en: "Competition", vi: "Cuộc thi" },
    children: [
      { href: "/competition", label: { en: "Overview", vi: "Tổng quan" } },
      { href: "/rules", label: { en: "Rules", vi: "Thể lệ" } },
      { href: "/competition/timeline", label: { en: "Timeline", vi: "Lịch trình" } },
      { href: "/competition/sponsors", label: { en: "Sponsors", vi: "Nhà tài trợ" } },
      { href: "/competition/judges", label: { en: "Judges", vi: "Giám khảo" } },
      { href: "/organizer/seasons/2026", label: { en: "2026 highlights", vi: "Dấu ấn 2026" } },
      { href: "/competition/faq", label: { en: "FAQ", vi: "FAQ" } },
    ],
  },
  { href: "/news", label: { en: "News", vi: "Tin tức" } },
  { href: "/forum", label: { en: "Forum", vi: "Diễn đàn" } },
  { href: "/dashboard", label: { en: "Team Workspace", vi: "Đội thi" } },
  { href: "/contact", label: { en: "Contact", vi: "Liên hệ" } },
];

type HeaderNotificationItem = {
  id: string;
  type: "message" | "team-invitation";
  title: string;
  description: string;
  href: string;
  createdAt: string;
  count: number;
  meta?: {
    senderName?: string;
    teamTag?: string;
    isMessageRequest?: boolean;
    isOrganizer?: boolean;
    isTeamRemoval?: boolean;
  };
};

function formatNotificationTime(locale: Locale, value: string) {
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "vi-VN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function NotificationMenu({
  isLoggedIn,
  locale,
}: {
  isLoggedIn: boolean;
  locale: Locale;
}) {
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<HeaderNotificationItem[]>([]);

  const refreshNotifications = useCallback(async () => {
    if (!isLoggedIn) {
      setUnreadCount(0);
      setItems([]);
      return;
    }

    const response = await fetch("/api/notifications", {
      cache: "no-store",
      credentials: "same-origin",
    });

    if (!response.ok) {
      return;
    }

    const payload = (await response.json()) as {
      unreadCount: number;
      items: HeaderNotificationItem[];
    };
    setUnreadCount(payload.unreadCount);
    setItems(payload.items);
  }, [isLoggedIn]);

  useEffect(() => {
    queueMicrotask(() => {
      void refreshNotifications();
    });
  }, [refreshNotifications]);

  useEffect(() => {
    if (!isLoggedIn) {
      return;
    }

    const intervalId = window.setInterval(() => {
      void refreshNotifications();
    }, 10000);
    const handleRefresh = () => void refreshNotifications();

    window.addEventListener("focus", handleRefresh);
    window.addEventListener("attacker-notifications-refresh", handleRefresh);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleRefresh);
      window.removeEventListener("attacker-notifications-refresh", handleRefresh);
    };
  }, [isLoggedIn, refreshNotifications]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    window.addEventListener("mousedown", handlePointerDown);
    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
    };
  }, []);

  if (!isLoggedIn) {
    return null;
  }

  const handleButtonClick = () => {
    if (unreadCount <= 0) {
      router.push("/messages");
      return;
    }

    setIsOpen((current) => !current);
  };

  const getItemDescription = (item: HeaderNotificationItem) => {
    if (item.type === "team-invitation") {
      return locale === "en"
        ? `${item.meta?.senderName ?? "A team leader"} invited you to join ${item.title}.`
        : `${item.meta?.senderName ?? "Một đội trưởng"} đã mời bạn vào đội ${item.title}.`;
    }

    if (item.meta?.isTeamRemoval) {
      const lines = item.description.split("\n").map((line) => line.trim()).filter(Boolean);
      const localizedLines = locale === "en" ? lines.slice(1, 3) : lines.slice(4, 6);
      return localizedLines.length > 0 ? localizedLines.join(" ") : item.description;
    }

    if (item.meta?.isMessageRequest) {
      return locale === "en"
        ? `First message request: ${item.description}`
        : `Yêu cầu nhắn tin đầu tiên: ${item.description}`;
    }

    if (item.meta?.isOrganizer) {
      return locale === "en"
        ? `Organizer support message: ${item.description}`
        : `Tin nhắn hỗ trợ từ ban tổ chức: ${item.description}`;
    }

    return item.description;
  };

  const getItemTitle = (item: HeaderNotificationItem) => {
    if (item.type === "message" && item.meta?.isTeamRemoval) {
      return locale === "en" ? "Team removal notice" : "Thông báo rời đội";
    }

    if (item.type === "message" && item.meta?.isMessageRequest) {
      return locale === "en"
        ? `Message request from ${item.meta?.senderName ?? item.title}`
        : `Yêu cầu nhắn tin từ ${item.meta?.senderName ?? item.title}`;
    }

    if (item.type === "message" && item.meta?.isOrganizer) {
      return locale === "en"
        ? `Organizer support · ${item.meta?.senderName ?? item.title}`
        : `Hỗ trợ ban tổ chức · ${item.meta?.senderName ?? item.title}`;
    }

    return item.title;
  };

  const getItemBadgeLabel = (item: HeaderNotificationItem) => {
    if (item.type === "message") {
      if (item.meta?.isTeamRemoval) {
        return locale === "en" ? "Team update" : "Cập nhật đội";
      }

      if (item.meta?.isMessageRequest) {
        return locale === "en" ? "Message request" : "Yêu cầu nhắn tin";
      }

      return locale === "en" ? `${item.count} unread` : `${item.count} chưa đọc`;
    }

    return locale === "en" ? "Invite" : "Lời mời";
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={handleButtonClick}
        className="theme-text-strong relative inline-flex h-10 w-10 items-center justify-center rounded-md transition-colors hover:bg-blue-500/10"
        aria-label={locale === "en" ? "Open notifications" : "Mở thông báo"}
        aria-haspopup={unreadCount > 0 ? "menu" : undefined}
        aria-expanded={unreadCount > 0 ? isOpen : undefined}
      >
        <Bell className="h-[1.125rem] w-[1.125rem]" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-700 px-1 text-[0.65rem] font-bold leading-none text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </button>

      {isOpen && unreadCount > 0 ? (
        <div
          role="menu"
          className="theme-profile-menu absolute right-0 top-full z-50 mt-3 w-[23rem] max-w-[calc(100vw-1rem)] overflow-hidden rounded-lg border p-2"
        >
          <div className="px-3 py-3">
            <p className="text-sm font-semibold theme-text-strong">
              {locale === "en" ? "Notifications" : "Thông báo"}
            </p>
          </div>
          <div className="max-h-[22rem] overflow-y-auto">
            {items.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                role="menuitem"
                onClick={() => setIsOpen(false)}
                className={cn(
                  "grid gap-1 rounded-md border px-3 py-3 transition-colors hover:bg-blue-500/10",
                  item.meta?.isTeamRemoval
                    ? "border-rose-300/36 bg-rose-400/10"
                    : item.meta?.isMessageRequest
                    ? "border-amber-300/34 bg-amber-400/10"
                    : item.meta?.isOrganizer
                      ? "border-cyan-300/28 bg-cyan-400/10"
                      : "border-transparent",
                )}
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="truncate text-sm font-semibold theme-text-strong">{getItemTitle(item)}</span>
                  <span
                    className={cn(
                      "shrink-0 rounded px-2 py-0.5 text-[0.7rem] font-semibold",
                      item.meta?.isTeamRemoval
                        ? "bg-rose-400/15 text-rose-900 dark:text-rose-100"
                        : item.meta?.isMessageRequest
                        ? "bg-amber-400/15 text-amber-950 dark:text-amber-100"
                        : item.meta?.isOrganizer
                          ? "bg-cyan-400/15 text-cyan-900 dark:text-cyan-100"
                          : "bg-blue-500/10 theme-text-body",
                    )}
                  >
                    {getItemBadgeLabel(item)}
                  </span>
                </span>
                <span className="line-clamp-2 text-xs leading-5 theme-text-muted">{getItemDescription(item)}</span>
                <span className="text-xs theme-text-muted">
                  {formatNotificationTime(locale, item.createdAt)}
                </span>
              </Link>
            ))}
          </div>
          <Link
            href="/messages"
            onClick={() => setIsOpen(false)}
            className="mt-2 flex items-center justify-center gap-2 border-t theme-border px-3 py-3 text-sm font-semibold theme-accent underline-offset-4 hover:underline"
          >
            {locale === "en" ? "Open message center" : "Mở trung tâm tin nhắn"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : null}
    </div>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const { locale, pageContent, theme, currentUser, setLocale, setTheme, signOutCurrentUser } = useSiteState();
  const [isPending, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [openDesktopDropdownHref, setOpenDesktopDropdownHref] = useState<string | null>(null);
  const [openMobileDropdownHref, setOpenMobileDropdownHref] = useState<string | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const isLoggedIn = Boolean(currentUser?.id);
  const isProfileRoute = pathname.startsWith("/profile");

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (!profileMenuRef.current?.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };

    window.addEventListener("mousedown", handlePointerDown);
    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
    };
  }, []);

  const toggleLocale = () => {
    const nextLocale = locale === "en" ? "vi" : "en";
    startTransition(() => {
      setLocale(nextLocale);
    });
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const topbarSlogan = pageContent.siteHeader.slogan;
  const topbarEmail = pageContent.siteHeader.email.trim();
  const topbarPhone = pageContent.siteHeader.phone.trim();
  const topbarFacebookLabel = pickText(locale, pageContent.siteHeader.facebookLabel);
  const topbarFacebookUrl = pageContent.siteHeader.facebookUrl.trim();
  const headerBrandLogoLightImage =
    pageContent.siteHeader.brandLogoLightImage || pageContent.siteHeader.brandLogoImage || "/attacker-2027.svg";
  const headerBrandLogoDarkImage =
    pageContent.siteHeader.brandLogoDarkImage || pageContent.siteHeader.brandLogoImage || headerBrandLogoLightImage;
  const topbarSupportLabel = locale === "en" ? "Support message" : "Nhắn hỗ trợ";

  const isActiveRoute = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const isActiveChildRoute = (href: string) => {
    if (href === "/competition") {
      return pathname === href;
    }

    return isActiveRoute(href);
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const desktop = window.matchMedia("(min-width: 80rem)");
    const closeMobileMenu = () => setIsOpen(false);
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMobileMenu();
    };
    desktop.addEventListener("change", closeMobileMenu);
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      desktop.removeEventListener("change", closeMobileMenu);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const topbarContactLinkClass =
    "topbar-contact-link h-8 items-center gap-2 px-2.5 text-xs font-medium text-white underline-offset-4 hover:underline lg:px-4 last:pr-0";
  const topbarContactIconClass = "topbar-contact-icon h-3.5 w-3.5 text-white";
  const topbarContactDividerClass = "h-3 w-px bg-white/30";
  const mobileLinkClass = "flex min-h-12 items-center px-2 text-base font-medium transition-colors hover:bg-blue-500/10";
  const mobileControlClass = "theme-panel-strong theme-text-strong inline-flex min-h-12 items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium";

  return (
    <header className="sticky top-0 z-50">
      <div className="theme-topbar">
        <div className="mx-auto max-w-7xl px-4 py-2 md:px-8 md:py-1">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-center text-[0.65rem] font-medium tracking-wide text-white md:text-left lg:text-xs">
                {pickText(locale, topbarSlogan)}
              </p>
            </div>

            <div className="hidden shrink-0 items-center md:flex">
              <div className="inline-flex items-center">
                <Link
                  className={cn("inline-flex", topbarContactLinkClass)}
                  href="/messages?organizer=1"
                  aria-label={topbarSupportLabel}
                >
                  <MessageCircle className={topbarContactIconClass} />
                  <span>{topbarSupportLabel}</span>
                </Link>
                <span className={topbarContactDividerClass} />
                <a
                  className={cn("inline-flex", topbarContactLinkClass)}
                  href={`mailto:${topbarEmail}`}
                  aria-label={topbarEmail}
                >
                  <Mail className={topbarContactIconClass} />
                  <span>{topbarEmail}</span>
                </a>
                <span className={topbarContactDividerClass} />
                <a
                  className={cn("inline-flex", topbarContactLinkClass)}
                  href={`tel:${topbarPhone}`}
                >
                  <PhoneCall className={topbarContactIconClass} />
                  <span>{topbarPhone}</span>
                </a>
                <span className={cn("hidden xl:block", topbarContactDividerClass)} />
                <a
                  className={cn("hidden xl:inline-flex", topbarContactLinkClass)}
                  href={topbarFacebookUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={topbarFacebookLabel}
                >
                  <FacebookIcon className={topbarContactIconClass} />
                  <span>{topbarFacebookLabel}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="theme-navbar border-b">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 md:px-8 xl:py-3">
          <Link href="/" className="min-w-0 shrink-0" onClick={() => setIsOpen(false)}>
            <HeaderBrandLogo
              lightImageSrc={headerBrandLogoLightImage}
              darkImageSrc={headerBrandLogoDarkImage}
              label="Attacker 2027"
            />
          </Link>

          <nav aria-label={locale === "en" ? "Main navigation" : "Điều hướng chính"} className="hidden items-center gap-7 xl:flex">
            {primaryNavItems.map((item) => {
              const isActive =
                isActiveRoute(item.href) ||
                item.children?.some((child) => isActiveRoute(child.href));
              const isDesktopDropdownOpen = openDesktopDropdownHref === item.href;

              return (
                <div
                  key={item.href}
                  className={cn(
                    "group relative py-2.5 text-sm font-medium",
                    isActive ? "theme-accent" : "theme-text-body",
                  )}
                  onMouseEnter={() => {
                    if (item.children) {
                      setOpenDesktopDropdownHref(item.href);
                    }
                  }}
                  onMouseLeave={() => {
                    if (item.children) {
                      setOpenDesktopDropdownHref((current) => (current === item.href ? null : current));
                    }
                  }}
                  onFocusCapture={() => {
                    if (item.children) {
                      setOpenDesktopDropdownHref(item.href);
                    }
                  }}
                  onBlurCapture={(event) => {
                    if (item.children && !event.currentTarget.contains(event.relatedTarget as Node | null)) {
                      setOpenDesktopDropdownHref((current) => (current === item.href ? null : current));
                    }
                  }}
                >
                  <Link
                    href={item.href}
                    onClick={() => setOpenDesktopDropdownHref(null)}
                    aria-current={pathname === item.href ? "page" : undefined}
                    className="inline-flex items-center gap-1.5"
                  >
                    <span>{pickText(locale, item.label)}</span>
                    {item.children ? (
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 transition-transform",
                          isDesktopDropdownOpen && "rotate-180",
                        )}
                      />
                    ) : null}
                  </Link>
                  <span
                    className={cn(
                      "pointer-events-none absolute inset-x-0 -bottom-[13px] h-0.5 bg-[var(--brand)] transition-opacity",
                      !isActive && "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100",
                    )}
                  />

                  {item.children ? (
                    <div
                      className={cn(
                        "absolute left-0 top-full z-30 w-56 pt-3 transition-opacity",
                        isDesktopDropdownOpen ? "visible opacity-100" : "invisible opacity-0",
                      )}
                    >
                      <div className="theme-nav-dropdown rounded-lg border p-1.5">
                        {item.children.map((child) => (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={() => setOpenDesktopDropdownHref(null)}
                            aria-current={pathname === child.href ? "page" : undefined}
                            className={cn(
                              "block rounded-md px-3 py-2.5 text-sm transition-colors",
                              isActiveChildRoute(child.href)
                                ? "theme-text-strong bg-blue-500/10"
                                : "theme-text-body hover:bg-blue-500/10",
                            )}
                          >
                            {pickText(locale, child.label)}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </nav>

          <div className="hidden items-center gap-1.5 xl:flex">
            <NotificationMenu isLoggedIn={isLoggedIn} locale={locale} />
            <HeaderTooltip
              label={
                theme === "dark"
                  ? locale === "en"
                    ? "Switch to light mode"
                    : "Chuyển sang chế độ sáng"
                  : locale === "en"
                    ? "Switch to dark mode"
                    : "Chuyển sang chế độ tối"
              }
            >
              <button
                type="button"
                onClick={toggleTheme}
                className="theme-text-strong inline-flex h-10 w-10 items-center justify-center rounded-md transition-colors hover:bg-blue-500/10"
                aria-label={locale === "en" ? "Toggle color theme" : "Đổi giao diện"}
              >
                {theme === "dark" ? (
                  <SunMedium className="h-[1.125rem] w-[1.125rem]" />
                ) : (
                  <MoonStar className="h-[1.125rem] w-[1.125rem]" />
                )}
              </button>
            </HeaderTooltip>
            <HeaderTooltip
              label={
                locale === "en"
                  ? "Switch to Vietnamese"
                  : "Chuyển sang tiếng Anh"
              }
            >
              <button
                type="button"
                onClick={toggleLocale}
                className="theme-text-strong mr-2 inline-flex h-10 items-center gap-2 rounded-md px-2.5 text-sm font-medium transition-colors hover:bg-blue-500/10"
              >
                <Globe2 className="h-4 w-4" />
                <span>{locale === "en" ? "VI" : "EN"}</span>
                {isPending ? <span className="theme-text-soft text-xs">...</span> : null}
              </button>
            </HeaderTooltip>
            {isLoggedIn ? (
              <div ref={profileMenuRef} className="relative">
                <button
                  type="button"
                  aria-label={locale === "en" ? "Open profile menu" : "Mở menu hồ sơ"}
                  aria-haspopup="menu"
                  aria-expanded={isProfileMenuOpen}
                  onClick={() => setIsProfileMenuOpen((current) => !current)}
                  className={cn(
                    "inline-flex items-center justify-center rounded-full border-2 p-0.5 transition-colors hover:border-[var(--brand)]",
                    isProfileRoute || isProfileMenuOpen ? "border-[var(--brand)]" : "border-transparent",
                  )}
                >
                  <GradientAvatar
                    label={currentUser.name}
                    tone={currentUser.avatarTone}
                    imageSrc={currentUser.avatarImageSrc}
                    className="h-9 w-9 rounded-full text-xs"
                  />
                </button>

                {isProfileMenuOpen ? (
                  <div
                    role="menu"
                    className="theme-profile-menu absolute right-0 top-full z-40 mt-3 w-[20rem] max-w-[calc(100vw-1rem)] rounded-lg border p-2"
                  >
                    <div className="theme-border border-b px-3 py-3">
                      <div className="flex items-center gap-3">
                        <GradientAvatar
                          label={currentUser.name}
                          tone={currentUser.avatarTone}
                          imageSrc={currentUser.avatarImageSrc}
                          className="h-11 w-11 rounded-full text-xs"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold leading-5 theme-text-strong">{currentUser.name}</p>
                          <p className="mt-1 break-all text-xs leading-5 theme-text-soft">{currentUser.email}</p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 grid gap-1">
                      <Link
                        href="/profile"
                        role="menuitem"
                        onClick={() => setIsProfileMenuOpen(false)}
                        className="inline-flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium theme-text-body transition-colors hover:bg-blue-500/10"
                      >
                        <UserRound className="h-4 w-4" />
                        <span>{locale === "en" ? "Profile" : "Hồ sơ"}</span>
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          void signOutCurrentUser();
                        }}
                        className="inline-flex items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm font-medium theme-text-body transition-colors hover:bg-blue-500/10"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>{locale === "en" ? "Log out" : "Đăng xuất"}</span>
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <Link
                href="/auth"
                className="theme-button-primary inline-flex h-10 items-center justify-center rounded-md px-5 text-sm font-semibold whitespace-nowrap transition-colors"
              >
                {locale === "en" ? "Log in" : "Đăng nhập"}
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setIsOpen((current) => !current);
              setOpenMobileDropdownHref(null);
              setIsProfileMenuOpen(false);
            }}
            className={cn(
              "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-blue-500/10 xl:hidden",
              isOpen ? "bg-blue-500/10 theme-accent" : "theme-text-strong",
            )}
            aria-label={locale === "en" ? "Toggle navigation" : isOpen ? "Đóng menu điều hướng" : "Mở menu điều hướng"}
            aria-expanded={isOpen}
          >
            {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {isOpen ? (
          <div className="absolute inset-x-0 top-full z-40 h-[calc(100dvh-100%)] overflow-y-auto overscroll-contain bg-[var(--header-bar)] px-4 pb-8 xl:hidden">
            <div className="mx-auto max-w-lg">
              <nav aria-label={locale === "en" ? "Main navigation" : "Điều hướng chính"} className="grid divide-y divide-[var(--line)]">
                {primaryNavItems.map((item) => {
                  const isActive =
                    isActiveRoute(item.href) ||
                    item.children?.some((child) => isActiveRoute(child.href));
                  const isDropdownOpen = openMobileDropdownHref === item.href;
                  const itemLabel = pickText(locale, item.label);

                  if (item.children) {
                    return (
                      <div key={item.href}>
                        <div className="flex items-stretch">
                          <Link
                            href={item.href}
                            onClick={() => setIsOpen(false)}
                            aria-current={pathname === item.href ? "page" : undefined}
                            className={cn(mobileLinkClass, "flex-1", isActive ? "theme-accent" : "theme-text-strong")}
                          >
                            {itemLabel}
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMobileDropdownHref((current) =>
                                current === item.href ? null : item.href,
                              )
                            }
                            className="inline-flex min-h-12 w-12 shrink-0 items-center justify-center transition-colors hover:bg-blue-500/10"
                            aria-label={
                              locale === "en"
                                ? `Toggle ${itemLabel} links`
                                : `Mở liên kết ${itemLabel}`
                            }
                            aria-expanded={isDropdownOpen}
                          >
                            <ChevronDown className={cn("h-4 w-4 transition duration-200", isDropdownOpen && "rotate-180")} />
                          </button>
                        </div>

                        {isDropdownOpen ? (
                          <div className="ml-2 mb-3 grid border-l theme-border pl-3">
                            {item.children.map((child) => (
                              <Link
                                key={child.href}
                                href={child.href}
                                onClick={() => setIsOpen(false)}
                                aria-current={pathname === child.href ? "page" : undefined}
                                className={cn(
                                  "flex min-h-11 items-center px-2 text-sm font-medium transition-colors hover:bg-blue-500/10",
                                  isActiveChildRoute(child.href) ? "theme-accent" : "theme-text-body",
                                )}
                              >
                                {pickText(locale, child.label)}
                              </Link>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    );
                  }

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsOpen(false)}
                      aria-current={pathname === item.href ? "page" : undefined}
                      className={cn(mobileLinkClass, isActive ? "theme-accent" : "theme-text-strong")}
                    >
                      {itemLabel}
                    </Link>
                  );
                })}
              </nav>

              <div className="grid gap-2 border-t theme-border pt-5">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className={mobileControlClass}
                  >
                    {theme === "dark" ? (
                      <SunMedium className="h-4 w-4 theme-accent" />
                    ) : (
                      <MoonStar className="h-4 w-4 theme-accent" />
                    )}
                    <span>
                      {theme === "dark"
                        ? locale === "en"
                          ? "Light"
                          : "Sáng"
                        : locale === "en"
                          ? "Dark"
                          : "Tối"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleLocale}
                    className={mobileControlClass}
                  >
                    <Globe2 className="h-4 w-4 theme-accent" />
                    <span>{locale === "en" ? "VI" : "EN"}</span>
                    {isPending ? <span className="theme-text-soft text-xs">...</span> : null}
                  </button>
                </div>

                {isLoggedIn ? (
                  <div className="grid gap-2">
                    <Link
                      href="/messages"
                      onClick={() => setIsOpen(false)}
                      className={mobileControlClass}
                    >
                      <Bell className="h-4 w-4 theme-accent" />
                      <span>{locale === "en" ? "Messages" : "Tin nhắn"}</span>
                    </Link>
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href="/profile"
                        onClick={() => setIsOpen(false)}
                        className={cn(
                          mobileControlClass,
                          isProfileRoute && "underline underline-offset-4",
                        )}
                      >
                        <GradientAvatar
                          label={currentUser.name}
                          tone={currentUser.avatarTone}
                          imageSrc={currentUser.avatarImageSrc}
                          className="h-7 w-7 rounded-full text-[10px]"
                        />
                        <span>{locale === "en" ? "Profile" : "Hồ sơ"}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setIsOpen(false);
                          void signOutCurrentUser();
                        }}
                        className={mobileControlClass}
                      >
                        <LogOut className="h-4 w-4" />
                        <span>{locale === "en" ? "Log out" : "Đăng xuất"}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <Link
                    href="/auth"
                    onClick={() => setIsOpen(false)}
                    className="theme-button-primary inline-flex min-h-12 items-center justify-center rounded-md px-4 text-center text-sm font-semibold"
                  >
                    {locale === "en" ? "Log in" : "Đăng nhập"}
                  </Link>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
}
