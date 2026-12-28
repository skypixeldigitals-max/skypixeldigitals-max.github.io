import { useState } from "react";
import type { OwnerData } from "@/lib/owner-sample";
import { daysBetween, inDays, lkr, monthLabel, monthReport, nextCheck, openMonths, plural, unreadAll, waiting } from "@/lib/owner-stats";
import { PageHead, type Page } from "./OwnerPortal";
import { Card, linkStyle, primary } from "./ui";
import { newVilla, VillaForm } from "./VillaDetails";

type Todo = { key: string; text: string; detail: string; villa: string; to: Page; days: number };

/** The team's first screen: what needs doing across every villa, then each villa at a glance. */
export function TeamHome({ all, open, addVilla }: { all: OwnerData[]; open: (villa: string, page: Page) => void; addVilla: (villa: OwnerData) => Promise<void> }) {
  const [adding, setAdding] = useState(false);
  const todo: Todo[] = all.flatMap((d) => {
    const list: Todo[] = [];
    const add = (key: string, text: string, detail: string, to: Page, date = d.today) => list.push({ key: d.id + key, text, detail, villa: d.id, to, days: daysBetween(d.today, date) });
    const chats = unreadAll(d, "team");
    const next = nextCheck(d);
    if (chats) add("chat", `Reply to ${d.owner}`, plural(chats, "new message"), "messages");
    if (!next) add("check", "Book the next check", "None is booked", "upkeep");
    else if (daysBetween(d.today, next.date) <= 14) add("check", next.title, inDays(d.today, next.date), "upkeep", next.date);
    const unlocked = openMonths(d);
    if (unlocked.length) add("statement", `Lock the ${monthLabel(unlocked[0])} statement`, unlocked.length > 1 ? `${unlocked.length} months open` : "Month finished", "statements");
    waiting(d).forEach((a) => add(a.id, `Waiting for approval: ${a.title}`, lkr(a.cost), "upkeep", a.answerBy));
    d.jobs.filter((j) => j.state !== "done" && daysBetween(d.today, j.date) <= 7).forEach((j) => add(j.id, j.title, inDays(d.today, j.date), "upkeep", j.date));
    d.stays.filter((s) => s.status === "pending").forEach((s) => add(s.id, `Pending booking: ${s.guest}`, inDays(d.today, s.checkIn), "bookings", s.checkIn));
    return list;
  }).sort((a, b) => a.days - b.days);
  const month = all[0].today.slice(0, 7);

  return (
    <div>
      <PageHead title="All villas">
        <button type="button" aria-expanded={adding} onClick={() => setAdding((a) => !a)} className={primary}>Add a villa</button>
      </PageHead>
      {adding && (
        <VillaForm
          today={all[0].today}
          onClose={() => setAdding(false)}
          onSave={async (values) => {
            const villa = newVilla(values, all[0].today);
            await addVilla(villa);
            open(villa.id, "details");
          }}
        />
      )}
      <Card title="To do">
        <ul className="divide-y divide-rule px-5">
          {todo.map((t) => (
            <li key={t.key}>
              <button type="button" onClick={() => open(t.villa, t.to)} className="grid w-full cursor-pointer grid-cols-[minmax(0,2fr)_minmax(0,1fr)_8rem] items-center gap-4 py-4 text-left text-sm hover:text-forest hover:underline max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-y-1">
                <span className="font-semibold">{t.text}</span>
                <span className="text-muted max-md:row-start-2">{all.find((d) => d.id === t.villa)!.villa}</span>
                <span className="text-right text-muted">{t.detail}</span>
              </button>
            </li>
          ))}
          {!todo.length && <li className="py-5 text-sm text-muted">Nothing needs you right now.</li>}
        </ul>
      </Card>

      <div className="mt-6 grid grid-cols-2 gap-6 max-lg:grid-cols-1">
        {all.map((d) => {
          const r = monthReport(d, month);
          const guest = d.stays.find((s) => s.status === "confirmed" && s.checkIn <= d.today && s.checkOut > d.today);
          const next = nextCheck(d);
          return (
            <Card key={d.id} title={d.villa} action={<button type="button" onClick={() => open(d.id, "overview")} className={`${linkStyle} cursor-pointer`}>Open</button>}>
              <dl className="divide-y divide-rule px-5 text-sm">
                {[
                  ["Owner", d.owner],
                  ["Staying now", guest?.guest ?? "Empty"],
                  [`Income, ${monthLabel(month)}`, lkr(r.gross)],
                  ["Occupancy", `${r.occupancy}%`],
                  ["Next check", next ? inDays(d.today, next.date) : "Not booked"],
                  ["Booking sync", "Not connected yet"],
                ].map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-3"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}
              </dl>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
