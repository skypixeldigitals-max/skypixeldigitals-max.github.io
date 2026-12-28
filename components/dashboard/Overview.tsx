import { addMonths, dateLabel, lkr, monthReport, monthShort, monthsOf, monthLabel, nightsOf, plural } from "@/lib/owner-stats";
import { PageHead, type ViewProps } from "./OwnerPortal";
import { Card, MonthPicker, StageTag, Tag } from "./ui";
import { JOB_STATE } from "./Maintenance";

const link = "inline-flex min-h-11 items-center text-sm font-semibold text-forest underline-offset-4 hover:underline";

export function Overview({ data, month, setMonth }: ViewProps) {
  const now = monthReport(data, month);
  const prevMonth = addMonths(month, -1);
  const prev = prevMonth >= data.firstMonth ? monthReport(data, prevMonth) : null;
  const vs = `vs ${monthShort(prevMonth)}`;
  const percent = (a: number, b?: number) => (b ? { n: Math.round(((a - b) / b) * 100), text: "%" } : null);

  const arrivals = data.stays.filter((s) => s.checkOut > data.today).slice(0, 5);
  const jobs = data.jobs.filter((j) => j.state !== "done").sort((a, b) => a.date.localeCompare(b.date));
  const tiles = [
    { label: "Your payout", value: lkr(now.payout), delta: percent(now.payout, prev?.payout) },
    { label: "Booking income", value: lkr(now.gross), delta: percent(now.gross, prev?.gross) },
    { label: "Occupancy", value: `${now.occupancy}%`, delta: prev && { n: now.occupancy - prev.occupancy, text: " pts" } },
    { label: "Average nightly rate", value: lkr(now.average), delta: percent(now.average, prev?.average) },
  ];

  return (
    <div>
      <PageHead title="Overview">
        <MonthPicker month={month} first={data.firstMonth} last={data.lastMonth} onChange={setMonth} />
      </PageHead>

      <Card>
        <dl className="grid grid-cols-4 max-lg:grid-cols-2">
          {tiles.map((t, i) => (
            <div key={t.label} className={`border-rule p-5 max-md:p-4 ${i ? "lg:border-l" : ""} ${i % 2 ? "max-lg:border-l" : ""} ${i > 1 ? "max-lg:border-t" : ""}`}>
              <dt className="text-sm text-muted">{t.label}</dt>
              <dd className="mt-2 text-2xl font-bold tracking-[-0.02em] whitespace-nowrap max-md:text-lg">{t.value}</dd>
              <dd className="mt-1 min-h-5 text-sm text-muted">
                {t.delta && (
                  <>
                    <span className={`font-semibold ${t.delta.n > 0 ? "text-[#1d5a43]" : t.delta.n < 0 ? "text-[#a33a2a]" : ""}`}>
                      {t.delta.n > 0 ? "+" : t.delta.n < 0 ? "−" : ""}{Math.abs(t.delta.n)}{t.delta.text}
                    </span>{" "}{vs}
                  </>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </Card>
      {month >= data.today.slice(0, 7) && (
        <p className="mt-3 text-sm text-muted">{monthLabel(month)} isn’t finished, so these figures cover what’s booked so far.</p>
      )}

      <div className="mt-6 grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-6 max-lg:grid-cols-1">
        <Card title="Booking income by month">
          <IncomeChart data={data} month={month} setMonth={setMonth} />
        </Card>
        <Card title="Upkeep" action={<a href="#maintenance" className={link}>View all</a>}>
          <ul className="divide-y divide-rule px-5">
            {jobs.map((j) => (
              <li key={j.id} className="flex items-start justify-between gap-4 py-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{j.title}</p>
                  <p className="mt-1 text-sm text-muted">{dateLabel(j.date)} · {j.note}</p>
                </div>
                <Tag>{JOB_STATE[j.state]}</Tag>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Current and upcoming stays" className="mt-6" action={<a href="#bookings" className={link}>View all</a>}>
        <ul className="divide-y divide-rule px-5">
          {arrivals.map((s) => (
            <li key={s.id} className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_8rem_7rem] items-center gap-4 py-4 text-sm max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-4 max-md:gap-y-1">
              <p className="font-semibold">{s.guest}</p>
              <p className="text-muted max-md:col-start-1 max-md:row-start-2">{dateLabel(s.checkIn)} – {dateLabel(s.checkOut)} · {plural(nightsOf(s), "night")}</p>
              <p className="text-muted max-md:hidden">{s.channel ?? "Your own use"}</p>
              <p className="text-right max-md:row-span-2 max-md:row-start-1 max-md:col-start-2"><StageTag stay={s} today={data.today} /></p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

/** One bar per month; the chosen month is solid. Clicking a bar moves the whole page to it. */
function IncomeChart({ data, month, setMonth }: ViewProps) {
  const rows = monthsOf(data).map((m) => ({ m, r: monthReport(data, m) }));
  const step = 200_000;
  const top = Math.max(step, Math.ceil(Math.max(...rows.map((x) => x.r.gross)) / step) * step);
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  return (
    <div className="p-5">
      <div className="relative ml-12 h-56">
        {ticks.map((t) => (
          <div key={t} className="absolute inset-x-0 border-t border-rule" style={{ bottom: `${(t / top) * 100}%` }}>
            <span className="absolute right-full mr-3 -translate-y-1/2 text-xs text-muted tabular-nums">{t ? `${t / 1000}K` : 0}</span>
          </div>
        ))}
        <div className="absolute inset-0 flex">
          {rows.map(({ m, r }, i) => (
            <button
              key={m}
              type="button"
              aria-pressed={m === month}
              aria-label={`${monthLabel(m)}: ${lkr(r.gross)}, ${r.occupancy}% occupied`}
              onClick={() => setMonth(m)}
              className="group relative flex h-full flex-1 cursor-pointer items-end justify-center"
            >
              <span className={`w-6 max-w-[70%] rounded-t transition-colors ${m === month ? "bg-forest" : "bg-[#a9c0b5] group-hover:bg-[#7fa090]"}`} style={{ height: `${(r.gross / top) * 100}%` }} />
              <span className={`pointer-events-none absolute top-0 z-10 hidden rounded-md bg-ink px-3 py-2 text-left text-xs whitespace-nowrap text-white/80 group-hover:block group-focus-visible:block ${i < 2 ? "left-0" : i > rows.length - 3 ? "right-0" : ""}`}>
                <span className="block text-sm font-semibold text-white">{lkr(r.gross)}</span>
                {monthLabel(m)} · {r.occupancy}% occupied
              </span>
            </button>
          ))}
        </div>
      </div>
      <div aria-hidden className="mt-2 ml-12 flex text-center text-xs text-muted">
        {rows.map(({ m }) => <span key={m} className={`flex-1 ${m === month ? "font-semibold text-ink" : ""}`}>{monthShort(m)}</span>)}
      </div>
      <p className="mt-4 text-sm text-muted">LKR, before fees. Select a month to see its figures.</p>
    </div>
  );
}
