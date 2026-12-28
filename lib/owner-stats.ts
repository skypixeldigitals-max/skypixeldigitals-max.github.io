import type { Channel, OwnerData, Role, Stay, Topic, Update } from "./owner-sample";

/** All date maths is on ISO days in UTC, so a viewer's time zone can't shift a stay. */
const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const ms = (day: string) => Date.parse(`${day}T00:00:00Z`);

export const daysBetween = (from: string, to: string) => Math.round((ms(to) - ms(from)) / DAY);
export const addDays = (day: string, n: number) => iso(ms(day) + n * DAY);
export const nightsOf = (s: Stay) => daysBetween(s.checkIn, s.checkOut);
export const totalOf = (s: Stay) => (s.status === "cancelled" ? 0 : nightsOf(s) * s.nightly);

export const addMonths = (month: string, n: number) => {
  const [y, m] = month.split("-").map(Number);
  return iso(Date.UTC(y, m - 1 + n, 1)).slice(0, 7);
};
export const monthsOf = (data: OwnerData) => {
  const list: string[] = [];
  for (let m = data.firstMonth; m <= data.lastMonth; m = addMonths(m, 1)) list.push(m);
  return list;
};

/** 0 = Monday … 6 = Sunday. */
export const weekday = (day: string) => (new Date(ms(day)).getUTCDay() + 6) % 7;

const fmt = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(ms(day));
export const monthLabel = (month: string) => fmt(`${month}-01`, { month: "long", year: "numeric" });
export const monthShort = (month: string) => fmt(`${month}-01`, { month: "short" });
export const dateLabel = (day: string) => fmt(day, { day: "numeric", month: "short" });
export const dateFull = (day: string) => fmt(day, { day: "numeric", month: "short", year: "numeric" });

export const lkr = (n: number) => `${n < 0 ? "−" : ""}LKR ${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
/** Axis steps for a money chart: five at most, whatever the villa earns. */
export const axis = (highest: number) => {
  const step = [50_000, 100_000, 200_000, 500_000, 1_000_000, 2_000_000].find((n) => highest <= n * 5) ?? 5_000_000;
  const count = Math.max(1, Math.ceil(highest / step));
  return { top: count * step, ticks: Array.from({ length: count + 1 }, (_, i) => i * step) };
};
export const axisLabel = (n: number) => (n >= 1_000_000 ? `${n / 1_000_000}M` : n ? `${n / 1000}K` : "0");
/** 0.125 reads as 12.5%. */
export const percent = (share: number) => `${Math.round(share * 1000) / 10}%`;
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Nights of a stay that fall inside the month. */
export const nightsIn = (s: Stay, month: string) => {
  const start = `${month}-01`;
  const end = `${addMonths(month, 1)}-01`;
  return Math.max(0, daysBetween(s.checkIn > start ? s.checkIn : start, s.checkOut < end ? s.checkOut : end));
};

export const stageOf = (s: Stay, today: string) =>
  s.status === "cancelled" ? "Cancelled"
  : s.status === "pending" ? "Pending"
  : s.checkOut <= today ? "Completed"
  : s.checkIn <= today ? "Staying now"
  : "Confirmed";

/**
 * One month's money and nights, from confirmed guest stays. Income is counted
 * by the night, so a stay across two months is split between them. A locked
 * month gives back the figures it was locked with.
 */
export const monthReport = (data: OwnerData, month: string): MonthReport => data.statements?.[month]?.report ?? liveReport(data, month);

function liveReport(data: OwnerData, month: string) {
  const lines = data.stays
    .filter((s) => s.kind === "guest" && s.status === "confirmed" && nightsIn(s, month) > 0)
    .map((s) => {
      const nights = nightsIn(s, month);
      const gross = nights * s.nightly;
      return { stay: s, nights, gross, channelFee: Math.round(gross * data.channelFee[s.channel as Channel]) };
    });
  const jobs = data.jobs.filter((j) => j.state === "done" && j.cost > 0 && j.date.startsWith(month));
  const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
  const gross = sum(lines.map((l) => l.gross));
  const channelFees = sum(lines.map((l) => l.channelFee));
  const management = Math.round(gross * data.managementFee);
  const maintenance = sum(jobs.map((j) => j.cost));
  const nights = sum(lines.map((l) => l.nights));
  const days = daysBetween(`${month}-01`, `${addMonths(month, 1)}-01`);
  return {
    lines, jobs, rate: data.managementFee, gross, channelFees, management, maintenance, nights, days,
    payout: gross - channelFees - management - maintenance,
    occupancy: Math.round((nights / days) * 100),
    average: nights ? Math.round(gross / nights) : 0,
  };
}
export type MonthReport = ReturnType<typeof liveReport>;

/** Finished months whose statement hasn't been locked yet, oldest first. */
export const openMonths = (data: OwnerData) =>
  monthsOf(data).filter((m) => m < data.today.slice(0, 7) && !data.statements?.[m]);

/** The first locked month whose money this change to a stay would alter. Null stands for "no stay". */
export function lockedBy(data: OwnerData, before: Stay | null, after: Stay | null) {
  const part = (s: Stay | null, month: string) => {
    const nights = s && s.kind === "guest" && s.status === "confirmed" ? nightsIn(s, month) : 0;
    return nights ? `${nights} ${s!.nightly} ${s!.channel}` : "";
  };
  return Object.keys(data.statements ?? {}).sort().find((m) => part(before, m) !== part(after, m));
}

/** The statement as CSV, which opens in Excel or Google Sheets. */
export function statementCsv(data: OwnerData, month: string) {
  const r = monthReport(data, month);
  const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const rows: (string | number)[][] = [
    [`Leona Properties owner statement${data.sample ? " (SAMPLE DATA)" : ""}`],
    ["Owner", data.owner],
    ["Property", data.villa],
    ["Month", monthLabel(month)],
    ["Status", data.statements?.[month] ? "Final" : "Not final"],
    [],
    ["Guest", "Channel", "Check-in", "Check-out", "Nights this month", "Income (LKR)", "Channel fee (LKR)"],
    ...r.lines.map((l) => [l.stay.guest, l.stay.channel ?? "", l.stay.checkIn, l.stay.checkOut, l.nights, l.gross, l.channelFee]),
    [],
    ["Booking income", r.gross],
    ["Channel fees", -r.channelFees],
    [`Management fee (${percent(r.rate)})`, -r.management],
    ...r.jobs.map((j) => [`${j.title} (${j.date})`, -j.cost]),
    ["Payout to owner", r.payout],
  ];
  return rows.map((row) => row.map(cell).join(",")).join("\r\n");
}

export const CHANNELS: Channel[] = ["Airbnb", "Booking.com", "Direct"];
const total = (list: number[]) => list.reduce((a, b) => a + b, 0);

/** Where bookings came from across a run of months. Money and nights are counted by the night. */
export function performance(data: OwnerData, months: string[]) {
  const reports = months.map((month) => ({ month, lines: monthReport(data, month).lines }));
  const lines = reports.flatMap((r) => r.lines);
  // By id, because a locked month holds its own copy of a stay.
  const stays = [...new Map(lines.map((l) => [l.stay.id, l.stay])).values()];
  const gross = total(lines.map((l) => l.gross));
  const channels = CHANNELS.map((channel) => {
    const own = lines.filter((l) => l.stay.channel === channel);
    const income = total(own.map((l) => l.gross));
    const nights = total(own.map((l) => l.nights));
    const fee = total(own.map((l) => l.channelFee));
    return {
      channel, income, nights, fee,
      bookings: stays.filter((s) => s.channel === channel).length,
      share: gross ? income / gross : 0,
      average: nights ? Math.round(income / nights) : 0,
    };
  });
  const lead = stays.map((s) => daysBetween(s.bookedOn, s.checkIn));
  const buckets = ([["Under 2 weeks", 0, 14], ["2 to 4 weeks", 14, 28], ["1 to 2 months", 28, 60], ["Over 2 months", 60, Infinity]] as const)
    .map(([label, from, to]) => ({ label, count: lead.filter((n) => n >= from && n < to).length }));
  return {
    gross, channels, buckets,
    bookings: stays.length,
    nights: total(lines.map((l) => l.nights)),
    averageStay: stays.length ? total(stays.map(nightsOf)) / stays.length : 0,
    averageLead: lead.length ? Math.round(total(lead) / lead.length) : 0,
    byMonth: reports.map((r) => ({
      month: r.month,
      parts: CHANNELS.map((c) => total(r.lines.filter((l) => l.stay.channel === c).map((l) => l.gross))),
    })),
  };
}

/** The first stay already on any of these nights, if there is one. */
export const clashOf = (data: OwnerData, checkIn: string, checkOut: string, except?: string) =>
  data.stays.find((s) => s.id !== except && s.status !== "cancelled" && s.checkIn < checkOut && checkIn < s.checkOut);

export const unread = (data: OwnerData, role: Role, topic: Topic) =>
  data.messages.filter((m) => m.topic === topic).slice(data.seen[role][topic]).filter((m) => m.from !== role).length;
export const unreadAll = (data: OwnerData, role: Role) =>
  total((["management", "finance", "maintenance"] as const).map((t) => unread(data, role, t)));

export const nextCheck = (data: OwnerData) =>
  data.checks.filter((c) => c.state === "booked").sort((a, b) => a.date.localeCompare(b.date))[0];
export const lastCheck = (data: OwnerData) =>
  data.checks.filter((c) => c.state === "done").sort((a, b) => b.date.localeCompare(a.date))[0];
export const waiting = (data: OwnerData) => data.approvals.filter((a) => a.state === "waiting");

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
/** Adds a line to the owner's update feed. */
export const logged = (data: OwnerData, area: Update["area"], text: string): OwnerData => ({
  ...data, updates: [{ id: newId(), date: data.today, area, text }, ...data.updates],
});
export const inDays = (from: string, to: string) => {
  const n = daysBetween(from, to);
  return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n < 0 ? `${plural(-n, "day")} overdue` : `In ${n} days`;
};
