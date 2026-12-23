"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { useSiteState } from "@/components/providers/site-state-provider";
import { ScrollToTopButton } from "@/components/scroll-to-top-button";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export function SiteShell({ children }: { children: ReactNode }) {
  const { theme, locale } = useSiteState();
  const pathname = usePathname();
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");

  return (
    <div data-theme={theme} className="theme-shell relative flex min-h-screen flex-col overflow-x-clip">
      <SiteHeader />
      <main className={`mx-auto w-full flex-1 px-4 pb-12 pt-6 md:px-8 md:pt-8 ${isAdminRoute ? "max-w-none" : "max-w-7xl"}`}>
        {children}
      </main>
      <SiteFooter />
      <ScrollToTopButton locale={locale} />
    </div>
  );
}
