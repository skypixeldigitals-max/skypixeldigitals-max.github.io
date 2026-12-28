"use client";

import { useCallback, useEffect, useState } from "react";
import { brand } from "@/lib/content";
import type { OwnerData, Role, Topic } from "@/lib/owner-sample";
import { supabase } from "@/lib/supabase";
import { unreadAll, waiting } from "@/lib/owner-stats";
import { Bookings } from "./Bookings";
import { CalendarView } from "./CalendarView";
import { Messages } from "./Messages";
import { Overview } from "./Overview";
import { Performance } from "./Performance";
import { Statements } from "./Statements";
import { usePortal, type Change } from "./store";
import { TeamHome } from "./TeamHome";
import { Count, Icon } from "./ui";
import { Upkeep } from "./Upkeep";
import { VillaDetails } from "./VillaDetails";

const PAGES = [
  ["home", "All villas"],
  ["overview", "Overview"],
  ["performance", "Performance"],
  ["calendar", "Calendar"],
  ["bookings", "Bookings"],
  ["upkeep", "Upkeep"],
  ["messages", "Messages"],
  ["statements", "Statements"],
  ["details", "Villa details"],
] as const;
export type Page = (typeof PAGES)[number][0];
/** Pages only the team has. */
const TEAM_ONLY: Page[] = ["home", "details"];
/** On a phone these sit in the bottom bar; the rest are under More. */
const BAR: Record<Role, Page[]> = {
  owner: ["overview", "calendar", "upkeep", "messages"],
  team: ["home", "bookings", "upkeep", "messages"],
};

export type ViewProps = {
  data: OwnerData;
  role: Role;
  month: string;
  setMonth: (m: string) => void;
  update: (change: Change) => void;
  /** Opens a chat with the message already started. */
  ask: (topic: Topic, text: string) => void;
  draft: { topic: Topic; text: string } | null;
};

const CHAT = brand.whatsapp.split("?")[0];

/** Waits for the login check and the first load, then shows the portal. */
export function OwnerPortal({ role }: { role: Role }) {
  const { all, update, addVilla, problem } = usePortal(role);
  if (all?.length) return <Portal role={role} all={all} update={update} addVilla={addVilla} problem={problem} />;
  return (
    <main className="grid min-h-screen place-items-center bg-paper p-6 text-center text-ink">
      <div role="status">
        <p>{problem || (all ? "There are no villas on this login yet. Message Leona and we’ll sort it out." : "Loading your dashboard…")}</p>
        {(problem || all) && <button type="button" onClick={signOut} className="mt-2 min-h-11 cursor-pointer font-semibold underline underline-offset-4">Sign out</button>}
      </div>
    </main>
  );
}

/** Signs out this device only. */
const signOut = () => supabase.auth.signOut({ scope: "local" });

function Portal({ role, all, update, addVilla, problem }: { role: Role; all: OwnerData[]; update: (id: string, change: Change) => void; addVilla: (villa: OwnerData) => Promise<void>; problem: string }) {
  const [id, setId] = useState(all[0].id);
  const data = all.find((p) => p.id === id) ?? all[0];
  const start: Page = role === "team" ? "home" : "overview";
  const pages = PAGES.filter(([p]) => role === "team" || !TEAM_ONLY.includes(p));
  const [page, setPage] = useState<Page>(start);
  const [month, setMonth] = useState(data.today.slice(0, 7));
  const [more, setMore] = useState(false);
  const [draft, setDraft] = useState<ViewProps["draft"]>(null);

  // The page lives in the address (#calendar), so Back, reload and shared links work.
  useEffect(() => {
    const go = () => {
      const hash = location.hash.slice(1);
      setPage(PAGES.find(([p]) => p === hash && (role === "team" || !TEAM_ONLY.includes(p)))?.[0] ?? start);
      setMore(false);
      if (hash !== "messages") setDraft(null);
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, [role, start]);

  const badge = (p: Page) =>
    p === "messages" ? unreadAll(data, role) : p === "upkeep" && role === "owner" ? waiting(data).length : 0;
  const change = useCallback((fn: Change) => update(id, fn), [update, id]);
  const ask: ViewProps["ask"] = (topic, text) => { setDraft({ topic, text }); location.hash = "messages"; };
  const view: ViewProps = { data, role, month, setMonth, update: change, ask, draft };
  const inBar = BAR[role].includes(page);
  const barItem = "relative flex min-h-14 flex-col items-center justify-center gap-1 text-[0.6875rem]";

  return (
    <div data-portal className="min-h-screen bg-paper text-ink md:grid md:grid-cols-[15rem_minmax(0,1fr)] print:block print:bg-white">
      <aside className="flex flex-col bg-forest-deep text-white md:sticky md:top-0 md:h-screen md:overflow-y-auto print:hidden">
        <a href="/" className="flex min-h-16 items-center gap-3 px-5 font-semibold md:min-h-20">
          <img src="/brand/logo-shield.webp" alt="" width={257} height={182} className="h-7 w-auto brightness-0 invert" />
          Leona Properties
        </a>
        <nav aria-label={role === "team" ? "Leona team" : "Owner portal"} className="mt-2 space-y-1 px-3 max-md:hidden">
          {pages.map(([p, label]) => (
            <a
              key={p}
              href={`#${p}`}
              aria-current={page === p ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-sm transition-colors ${page === p ? "bg-white/10 font-semibold" : "font-medium text-white/75 hover:bg-white/5 hover:text-white"}`}
            >
              <Icon name={p} />
              <span className="flex-1">{label}</span>
              <Count n={badge(p)} />
            </a>
          ))}
        </nav>
        <div className="mt-auto border-t border-white/15 p-5 text-sm max-md:hidden">
          {role === "owner" && (
            <>
              <p className="text-white/70">Something urgent?</p>
              <a href={CHAT} target="_blank" rel="noopener" className="mt-1 inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:text-gold-bright">WhatsApp Leona</a>
            </>
          )}
          <button type="button" onClick={signOut} className="block min-h-11 cursor-pointer font-semibold underline underline-offset-4 hover:text-gold-bright">Sign out</button>
        </div>
      </aside>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-white/15 bg-forest-deep pb-[env(safe-area-inset-bottom)] text-white md:hidden print:hidden">
        {more && (
          <div id="more-pages" className="border-b border-white/15 p-2">
            {pages.filter(([p]) => !BAR[role].includes(p)).map(([p, label]) => (
              <a key={p} href={`#${p}`} onClick={() => setMore(false)} aria-current={page === p ? "page" : undefined} className={`flex min-h-12 items-center gap-3 px-4 text-sm font-semibold ${page === p ? "text-gold-bright" : ""}`}>
                <Icon name={p} />{label}
              </a>
            ))}
            <button type="button" onClick={signOut} className="min-h-12 w-full cursor-pointer px-4 text-left text-sm font-semibold">Sign out</button>
          </div>
        )}
        <div className="grid grid-cols-5">
          {pages.filter(([p]) => BAR[role].includes(p)).map(([p, label]) => (
            <a key={p} href={`#${p}`} aria-current={page === p ? "page" : undefined} className={`${barItem} ${page === p ? "font-semibold text-gold-bright" : "font-medium text-white/80"}`}>
              <Icon name={p} />{label}
              <span className="absolute top-1 left-1/2 ml-2"><Count n={badge(p)} /></span>
            </a>
          ))}
          <button type="button" aria-expanded={more} aria-controls="more-pages" onClick={() => setMore((m) => !m)} className={`${barItem} cursor-pointer ${more || !inBar ? "font-semibold text-gold-bright" : "font-medium text-white/80"}`}>
            <Icon name="more" />More
          </button>
        </div>
      </nav>

      <div data-tone="light" className="min-w-0">
        <header className="flex min-h-16 flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-rule bg-white px-8 py-2 text-sm max-md:px-4 print:hidden">
          {role === "team" || all.length > 1 ? (
            <label className="flex items-center gap-3 font-medium">
              Villa
              <select value={data.id} onChange={(e) => setId(e.target.value)} className="h-11 rounded-md border border-[#cfccc5] bg-white px-3 text-base">
                {all.map((p) => <option key={p.id} value={p.id}>{p.villa}</option>)}
              </select>
            </label>
          ) : (
            <p><span className="font-semibold">{data.villa}</span> <span className="text-muted">· {data.owner}</span></p>
          )}
          <p className="flex items-center gap-3 text-xs font-semibold text-muted">{role === "team" && "Leona team"}{data.sample && <span className="rounded bg-[#f6ecd6] px-2 py-1 text-[#6d5220]">Sample data</span>}</p>
        </header>
        <main id="main" className="mx-auto max-w-[76rem] px-8 pt-8 pb-16 max-md:px-4 max-md:pt-6 max-md:pb-28 print:p-0">
          {problem && <p role="alert" className="mb-6 rounded-md border border-[#e3b7ae] bg-[#fbeeeb] px-4 py-3 text-sm font-semibold text-[#8c2f21] print:hidden">{problem}</p>}
          {page === "home" && <TeamHome all={all} addVilla={addVilla} open={(villa, to) => { setId(villa); location.hash = to; }} />}
          {page === "overview" && <Overview {...view} />}
          {page === "performance" && <Performance data={data} />}
          {page === "calendar" && <CalendarView key={data.id} {...view} />}
          {page === "bookings" && <Bookings key={data.id} {...view} />}
          {page === "upkeep" && <Upkeep key={data.id} {...view} />}
          {page === "messages" && <Messages key={data.id} {...view} />}
          {page === "statements" && <Statements key={data.id} {...view} />}
          {page === "details" && <VillaDetails key={data.id} {...view} />}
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
