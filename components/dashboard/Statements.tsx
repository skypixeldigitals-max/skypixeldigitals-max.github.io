"use client";

import { useState } from "react";
import { addMonths, dateFull, dateLabel, lkr, logged, monthLabel, monthReport, monthsOf, nightsIn, percent, plural, statementCsv } from "@/lib/owner-stats";
import { PageHead, type ViewProps } from "./OwnerPortal";
import { Field, input, linkStyle, primary, secondary, Tag } from "./ui";

export function Statements({ data, role, month, setMonth, update }: ViewProps) {
  const current = data.today.slice(0, 7);
  const months = monthsOf(data).filter((m) => m <= current).reverse();
  // The month chosen elsewhere may be in the future, which has no statement yet.
  const chosen = month > current ? current : month;
  const r = monthReport(data, chosen);
  const locked = data.statements?.[chosen];
  const stateOf = (m: string) => (data.statements?.[m] ? "Final" : m < current ? "Not final" : "In progress");

  const download = () => {
    // The BOM makes Excel read the file as UTF-8.
    const url = URL.createObjectURL(new Blob(["\ufeff", statementCsv(data, chosen)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `leona-statement-${data.villa.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${chosen}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const row = "flex items-baseline justify-between gap-6 py-3";
  const money = "whitespace-nowrap tabular-nums";
  return (
    <div>
      <PageHead title="Statements" />
      <div className="grid grid-cols-[17rem_minmax(0,1fr)] items-start gap-6 max-lg:grid-cols-1 print:block">
        <div className="overflow-hidden rounded-lg border border-rule bg-white max-lg:hidden print:hidden">
          <ul className="divide-y divide-rule">
            {months.map((m) => (
              <li key={m}>
                <button type="button" aria-pressed={m === chosen} onClick={() => setMonth(m)} className={`w-full cursor-pointer border-l-4 px-4 py-3 text-left text-sm ${m === chosen ? "border-l-forest bg-paper" : "border-l-transparent hover:bg-paper"}`}>
                  <span className="flex items-center justify-between gap-3 font-semibold">{monthLabel(m)}<Tag>{stateOf(m)}</Tag></span>
                  <span className="mt-1 block text-muted tabular-nums">{lkr(monthReport(data, m).payout)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <label className="flex items-center gap-3 text-sm font-medium lg:hidden print:hidden">
          Month
          <select value={chosen} onChange={(e) => setMonth(e.target.value)} className="h-11 flex-1 rounded-md border border-[#cfccc5] bg-white px-3 text-base">
            {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
          </select>
        </label>

        <article className="rounded-lg border border-rule bg-white p-8 max-md:p-5 print:border-0 print:p-0">
          <p className="mb-6 hidden text-lg font-bold print:block">Leona Properties · owner statement{data.sample && " (sample data)"}</p>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">{monthLabel(chosen)}</h2>
              <p className="mt-1 text-sm text-muted">{data.villa} · {data.owner}</p>
              <p className="mt-1 text-sm text-muted">{locked ? `Final. Payout date ${dateFull(locked.payOn)}` : chosen < current ? "The month has ended. Leona is still checking these figures." : "Not final until the month ends"}</p>
            </div>
            <div className="flex flex-wrap gap-3 print:hidden">
              <button type="button" onClick={() => window.print()} className={primary}>Print or save PDF</button>
              <button type="button" onClick={download} className={secondary}>Download spreadsheet</button>
            </div>
          </div>

          {role === "team" && chosen < current && <Lock key={chosen + !!locked} data={data} month={chosen} update={update} />}

          <h3 className="mt-8 text-sm font-semibold">Bookings</h3>
          <ul className="mt-2 divide-y divide-rule border-y border-rule text-sm">
            {r.lines.map((l) => (
              <li key={l.stay.id} className={row}>
                <span><span className="font-medium">{l.stay.guest}</span> <span className="text-muted">· {l.stay.channel} · {l.nights} × {lkr(l.stay.nightly)}</span></span>
                <span className={money}>{lkr(l.gross)}</span>
              </li>
            ))}
            {!r.lines.length && <li className="py-3 text-muted">No bookings this month.</li>}
          </ul>

          <h3 className="mt-8 text-sm font-semibold">Summary</h3>
          <dl className="mt-2 divide-y divide-rule border-t border-rule text-sm">
            <div className={row}><dt>Booking income</dt><dd className={money}>{lkr(r.gross)}</dd></div>
            <div className={row}><dt>Channel fees</dt><dd className={money}>{lkr(-r.channelFees)}</dd></div>
            <div className={row}><dt>Management fee ({percent(r.rate)})</dt><dd className={money}>{lkr(-r.management)}</dd></div>
            {r.jobs.map((j) => <div key={j.id} className={row}><dt>{j.title} <span className="text-muted">· {dateLabel(j.date)}</span></dt><dd className={money}>{lkr(-j.cost)}</dd></div>)}
            <div className="flex items-baseline justify-between gap-6 border-t-2! border-forest! pt-4 text-lg font-bold"><dt>Your payout</dt><dd className={money}>{lkr(r.payout)}</dd></div>
          </dl>
        </article>
      </div>
    </div>
  );
}

/** Team only: locks a finished month, or reopens one with a reason the owner can read. */
function Lock({ data, month, update }: { month: string } & Pick<ViewProps, "data" | "update">) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const locked = data.statements?.[month];
  const name = monthLabel(month);
  const unsure = data.stays.filter((s) => s.kind === "guest" && s.status === "pending" && nightsIn(s, month) > 0).length;

  if (!open) {
    return (
      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-md bg-paper px-4 py-2 text-sm print:hidden">
        <p className="py-2">{locked ? `Locked on ${dateFull(locked.lockedOn)}. Later edits can’t change it.` : "Not locked. Edits to bookings, costs or fees still change it."}</p>
        <button type="button" onClick={() => setOpen(true)} className={locked ? `${linkStyle} cursor-pointer` : primary}>{locked ? "Reopen" : "Lock statement"}</button>
      </div>
    );
  }
  return (
    <form
      noValidate
      className="mt-6 rounded-md bg-paper p-4 print:hidden"
      onSubmit={(e) => {
        e.preventDefault();
        const value = String(new FormData(e.currentTarget).get("value")).trim();
        if (!value) return setError(locked ? "Say why you’re reopening it." : "Choose the payout date.");
        update((d) => {
          const { [month]: _, ...rest } = d.statements ?? {};
          return locked
            ? logged({ ...d, statements: rest }, "Money", `${name} statement reopened: ${value}`)
            : logged({ ...d, statements: { ...rest, [month]: { lockedOn: d.today, payOn: value, report: monthReport(d, month) } } }, "Money", `${name} statement is final. Payout date ${dateLabel(value)}`);
        });
        setOpen(false);
      }}
    >
      <p className="text-sm">
        {locked
          ? "The figures will go back to following the bookings and costs, so the payout may change. The owner sees your reason."
          : `This fixes ${name} at ${lkr(monthReport(data, month).payout)}, and the owner sees it as final.`}
        {!locked && unsure > 0 && <strong> {plural(unsure, "pending booking")} in this month won’t be included.</strong>}
      </p>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        {locked
          ? <Field label="Reason" className="w-80 max-md:w-full"><input name="value" autoFocus maxLength={150} className={input} /></Field>
          : <Field label="Payout date" className="w-48 max-md:w-full"><input name="value" type="date" autoFocus defaultValue={`${addMonths(month, 1)}-05`} className={input} /></Field>}
        <button type="submit" className={primary}>{locked ? "Reopen statement" : "Lock statement"}</button>
        <button type="button" onClick={() => setOpen(false)} className={secondary}>Cancel</button>
      </div>
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-[#a33a2a]">{error}</p>}
    </form>
  );
}
