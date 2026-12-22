"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { useSiteState } from "@/components/providers/site-state-provider";
import { ScrollToTopButton } from "@/components/scroll-to-top-button";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export function SiteShell({ children }: { children: ReactNode }) {
  const { theme } = useSiteState();
  const pathname = usePathname();
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");

  return (
    <div data-theme={theme} className="theme-shell relative min-h-screen overflow-x-clip">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.2] [mask-image:linear-gradient(180deg,rgba(0,0,0,0.55),transparent_72%)]"
        style={{
          backgroundImage:
            "linear-gradient(var(--grid-line) 1px, transparent 1px), linear-gradient(90deg, var(--grid-line) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />
      <div className="relative flex min-h-screen flex-col">
        <SiteHeader />
        <main className={`mx-auto w-full flex-1 px-4 pb-12 pt-6 md:px-8 md:pt-8 ${isAdminRoute ? "max-w-none" : "max-w-7xl"}`}>
          {children}
        </main>
        <SiteFooter />
        <ScrollToTopButton />
      </div>
    </div>
  );
}
