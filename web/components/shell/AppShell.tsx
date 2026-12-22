"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { cn } from "../../lib/cn";
import { Mark } from "../brand/Mark";
import { QuickStart } from "../decisions/QuickStart";
import { AppStateProvider, useAppState } from "../providers/AppState";
import { ClearSampleDialog } from "../sample/ClearSampleDialog";

const links = [
  { href: "/dashboard", label: "Board" },
  { href: "/map", label: "Map" },
  { href: "/decisions", label: "Decisions" },
  { href: "/insights", label: "Insights" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <AppStateProvider>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2.5 focus:shadow-lift"
      >
        Skip to content
      </a>
      <TopBar />
      <div className="mx-auto w-full max-w-[1360px] px-4 pb-16 pt-5 sm:px-6 lg:px-8">
        <SampleBanner />
        <Notice />
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
      </div>
    </AppStateProvider>
  );
}

function TopBar() {
  const pathname = usePathname();
  const [adding, setAdding] = useState(false);
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-[1360px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/dashboard"
          className="press flex min-h-14 shrink-0 items-center gap-2.5 rounded-lg pr-2"
        >
          <Mark size={30} className="brand-mark" />
          <span className="text-[15px] font-semibold uppercase leading-none tracking-[0.1em] text-ink">
            Decision Debt <span className="hidden sm:inline">Tracker</span>
          </span>
        </Link>
        <nav aria-label="Primary" className="hidden flex-1 md:block">
          <NavLinks pathname={pathname} />
        </nav>
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="press ml-auto inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-strong"
        >
          <Plus size={16} aria-hidden="true" />
          Add decision
        </button>
      </div>
      <nav aria-label="Primary" className="border-t border-line md:hidden">
        <div className="overflow-x-auto px-1">
          <NavLinks pathname={pathname} compact />
        </div>
      </nav>
      {adding ? <QuickStart onClose={() => setAdding(false)} /> : null}
    </header>
  );
}

function NavLinks({
  pathname,
  compact,
}: {
  pathname: string;
  compact?: boolean;
}) {
  return (
    <ul
      className={cn(
        "flex items-center whitespace-nowrap",
        compact ? "justify-between" : "gap-1",
      )}
    >
      {links.map((link) => {
        const active =
          pathname === link.href ||
          pathname.startsWith(`${link.href}/`) ||
          (link.href === "/dashboard" && pathname === "/");
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "press relative inline-flex min-h-11 items-center rounded-lg font-medium",
                compact ? "px-2 text-[15px]" : "px-3 text-[15px]",
                active
                  ? "text-ink"
                  : "text-muted hover:bg-canvas hover:text-ink",
              )}
            >
              {link.label}
              {active ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute bottom-0.5 h-0.5 rounded-full bg-ink",
                    compact ? "inset-x-2" : "inset-x-3",
                  )}
                />
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function SampleBanner() {
  const { sampleIds } = useAppState();
  const [confirming, setConfirming] = useState(false);
  if (sampleIds.length === 0) return null;
  return (
    <section
      aria-label="Sample team"
      className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-card bg-ink px-4 py-3 text-[15px] text-white sm:px-5"
    >
      <p>Sample team. Examples only.</p>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="press inline-flex min-h-11 items-center rounded-lg border border-white/30 px-4 text-sm font-semibold hover:bg-white/10"
      >
        Clear sample team
      </button>
      {confirming ? (
        <ClearSampleDialog onClose={() => setConfirming(false)} />
      ) : null}
    </section>
  );
}

function Notice() {
  const { notice, noticeSticky, dismissNotice } = useAppState();
  const pathname = usePathname();
  const shownOn = useRef(pathname);
  // A confirmation belongs to the page where it happened; it clears when you move on.
  useEffect(() => {
    if (pathname === shownOn.current) return;
    shownOn.current = pathname;
    if (notice && !noticeSticky) dismissNotice();
  }, [pathname, notice, noticeSticky, dismissNotice]);
  if (!notice) return null;
  return (
    <div
      className="mb-4 flex items-center justify-between gap-3 rounded-card border border-line bg-surface py-1.5 pl-4 pr-1.5 text-[15px]"
      role="status"
    >
      <p>{notice}</p>
      <button
        type="button"
        className="press inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-canvas hover:text-ink"
        onClick={dismissNotice}
        aria-label="Dismiss message"
      >
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
