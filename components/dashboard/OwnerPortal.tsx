"use client";

import { useEffect, useState } from "react";
import { brand } from "@/lib/content";
import type { OwnerData, Stay } from "@/lib/owner-sample";
import { Bookings } from "./Bookings";
import { CalendarView } from "./CalendarView";
import { Maintenance } from "./Maintenance";
import { Overview } from "./Overview";
import { Statements } from "./Statements";
import { Icon } from "./ui";

const PAGES = [
  ["overview", "Overview"],
  ["calendar", "Calendar"],
  ["bookings", "Bookings"],
  ["statements", "Statements"],
  ["maintenance", "Maintenance"],
] as const;
export type Page = (typeof PAGES)[number][0];
export type ViewProps = { data: OwnerData; month: string; setMonth: (m: string) => void };

const CHAT = brand.whatsapp.split("?")[0];

export function OwnerPortal({ data: source }: { data: OwnerData }) {
  const [page, setPage] = useState<Page>("overview");
  const [month, setMonth] = useState(source.today.slice(0, 7));
  const [added, setAdded] = useState<Stay[]>([]);
  const data = { ...source, stays: [...source.stays, ...added].sort((a, b) => a.checkIn.localeCompare(b.checkIn)) };

  // The page lives in the address (#calendar), so Back, reload and shared links work.
  useEffect(() => {
    const read = () => {
      const id = location.hash.slice(1);
      setPage(PAGES.find(([p]) => p === id)?.[0] ?? "overview");
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const view = { data, month, setMonth };
  return (
    <div data-portal className="min-h-screen bg-paper text-ink md:grid md:grid-cols-[15rem_minmax(0,1fr)] print:block print:bg-white">
      <aside className="flex flex-col bg-forest-deep text-white md:sticky md:top-0 md:h-screen print:hidden">
        <a href="/" className="flex min-h-16 items-center gap-3 px-5 font-semibold md:min-h-20">
          <img src="/brand/logo-shield.webp" alt="" width={257} height={182} className="h-7 w-auto brightness-0 invert" />
          Leona Properties
        </a>
        <nav
          aria-label="Owner portal"
          className="max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:grid max-md:grid-cols-5 max-md:border-t max-md:border-white/15 max-md:bg-forest-deep max-md:pb-[env(safe-area-inset-bottom)] md:mt-2 md:space-y-1 md:px-3"
        >
          {PAGES.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={page === id ? "page" : undefined}
              className={`flex items-center transition-colors max-md:min-h-14 max-md:flex-col max-md:justify-center max-md:gap-1 max-md:text-[0.625rem] md:min-h-11 md:gap-3 md:rounded-md md:px-3 md:text-sm ${
                page === id ? "font-semibold text-gold-bright md:bg-white/10 md:text-white" : "font-medium text-white/75 hover:text-white md:hover:bg-white/5"
              }`}
            >
              <Icon name={id} />
              {label}
            </a>
          ))}
        </nav>
        <div className="mt-auto border-t border-white/15 p-5 text-sm max-md:hidden">
          <p className="text-white/70">Questions about your villa?</p>
          <a href={CHAT} target="_blank" rel="noopener" className="mt-1 inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:text-gold-bright">
            Message Leona
          </a>
        </div>
      </aside>

      <div data-tone="light" className="min-w-0">
        <header className="flex min-h-16 flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-rule bg-white px-8 py-3 text-sm max-md:px-4 print:hidden">
          <p><span className="font-semibold">{data.villa}</span> <span className="text-muted">· {data.owner}</span></p>
          <p className="rounded bg-[#f6ecd6] px-2 py-1 text-xs font-semibold text-[#6d5220]">Sample data</p>
        </header>
        <main id="main" className="mx-auto max-w-[76rem] px-8 pt-8 pb-16 max-md:px-4 max-md:pt-6 max-md:pb-28 print:p-0">
          {page === "overview" && <Overview {...view} />}
          {page === "calendar" && <CalendarView {...view} onAdd={(s) => setAdded((a) => [...a, s])} />}
          {page === "bookings" && <Bookings data={data} />}
          {page === "statements" && <Statements {...view} />}
          {page === "maintenance" && <Maintenance data={data} />}
        </main>
      </div>
    </div>
  );
}

export function PageHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
      <h1 className="text-2xl font-bold tracking-[-0.01em]">{title}</h1>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </div>
  );
}
