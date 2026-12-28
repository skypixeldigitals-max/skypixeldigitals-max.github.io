import { addMonths, dateLabel, lkr, monthLabel, monthReport, monthsOf, statementCsv } from "@/lib/owner-stats";
import { PageHead, type ViewProps } from "./OwnerPortal";
import { primary, secondary, Tag } from "./ui";

export function Statements({ data, month, setMonth }: ViewProps) {
  const current = data.today.slice(0, 7);
  const months = monthsOf(data).filter((m) => m <= current).reverse();
  // The month chosen elsewhere may be in the future, which has no statement yet.
  const chosen = month > current ? current : month;
  const r = monthReport(data, chosen);
  const paid = chosen < current;

  const download = () => {
    // The BOM makes Excel read the file as UTF-8.
    const url = URL.createObjectURL(new Blob(["\ufeff", statementCsv(data, chosen)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `leona-sample-statement-${chosen}.csv`;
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
                  <span className="flex items-center justify-between gap-3 font-semibold">{monthLabel(m)}<Tag>{m < current ? "Paid" : "In progress"}</Tag></span>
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
          <p className="mb-6 hidden text-lg font-bold print:block">Leona Properties · owner statement (sample data)</p>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">{monthLabel(chosen)}</h2>
              <p className="mt-1 text-sm text-muted">{data.villa} · {data.owner}</p>
              <p className="mt-1 text-sm text-muted">{paid ? `Paid on ${dateLabel(`${addMonths(chosen, 1)}-05`)}` : "Not final until the month ends"}</p>
            </div>
            <div className="flex flex-wrap gap-3 print:hidden">
              <button type="button" onClick={() => window.print()} className={primary}>Print or save PDF</button>
              <button type="button" onClick={download} className={secondary}>Download spreadsheet</button>
            </div>
          </div>

          <h3 className="mt-8 text-sm font-semibold">Bookings</h3>
          <ul className="mt-2 divide-y divide-rule border-y border-rule text-sm">
            {r.lines.map((l) => (
              <li key={l.stay.id} className={row}>
                <span><span className="font-medium">{l.stay.guest}</span> <span className="text-muted">· {l.stay.channel} · {l.nights} × {lkr(l.stay.nightly)}</span></span>
                <span className={money}>{lkr(l.gross)}</span>
              </li>
            ))}
          </ul>

          <h3 className="mt-8 text-sm font-semibold">Summary</h3>
          <dl className="mt-2 divide-y divide-rule border-t border-rule text-sm">
            <div className={row}><dt>Booking income</dt><dd className={money}>{lkr(r.gross)}</dd></div>
            <div className={row}><dt>Channel fees</dt><dd className={money}>{lkr(-r.channelFees)}</dd></div>
            <div className={row}><dt>Management fee ({Math.round(data.managementFee * 100)}%)</dt><dd className={money}>{lkr(-r.management)}</dd></div>
            {r.jobs.map((j) => <div key={j.id} className={row}><dt>{j.title} <span className="text-muted">· {dateLabel(j.date)}</span></dt><dd className={money}>{lkr(-j.cost)}</dd></div>)}
            <div className="flex items-baseline justify-between gap-6 border-t-2! border-forest! pt-4 text-lg font-bold"><dt>Your payout</dt><dd className={money}>{lkr(r.payout)}</dd></div>
          </dl>
        </article>
      </div>
    </div>
  );
}
