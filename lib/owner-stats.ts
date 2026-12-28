import type { Channel, OwnerData, Stay } from "./owner-sample";

/** All date maths is on ISO days in UTC, so a viewer's time zone can't shift a stay. */
const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const ms = (day: string) => Date.parse(`${day}T00:00:00Z`);

export const daysBetween = (from: string, to: string) => Math.round((ms(to) - ms(from)) / DAY);
export const addDays = (day: string, n: number) => iso(ms(day) + n * DAY);
export const nightsOf = (s: Stay) => daysBetween(s.checkIn, s.checkOut);
export const totalOf = (s: Stay) => nightsOf(s) * s.nightly;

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
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Nights of a stay that fall inside the month. */
export const nightsIn = (s: Stay, month: string) => {
  const start = `${month}-01`;
  const end = `${addMonths(month, 1)}-01`;
  return Math.max(0, daysBetween(s.checkIn > start ? s.checkIn : start, s.checkOut < end ? s.checkOut : end));
};

export const stageOf = (s: Stay, today: string) =>
  s.status === "pending" ? "Pending"
  : s.checkOut <= today ? "Completed"
  : s.checkIn <= today ? "Staying now"
  : "Confirmed";

/**
 * One month's money and nights, from confirmed guest stays. Income is counted
 * by the night, so a stay across two months is split between them.
 */
export function monthReport(data: OwnerData, month: string) {
  const lines = data.stays
    .filter((s) => s.kind === "guest" && s.status === "confirmed" && nightsIn(s, month) > 0)
    .map((s) => {
      const nights = nightsIn(s, month);
      const gross = nights * s.nightly;
      return { stay: s, nights, gross, channelFee: Math.round(gross * data.channelFee[s.channel as Channel]) };
    });
  const jobs = data.jobs.filter((j) => j.cost > 0 && j.date.startsWith(month));
  const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
  const gross = sum(lines.map((l) => l.gross));
  const channelFees = sum(lines.map((l) => l.channelFee));
  const management = Math.round(gross * data.managementFee);
  const maintenance = sum(jobs.map((j) => j.cost));
  const nights = sum(lines.map((l) => l.nights));
  const days = daysBetween(`${month}-01`, `${addMonths(month, 1)}-01`);
  return {
    lines, jobs, gross, channelFees, management, maintenance, nights, days,
    payout: gross - channelFees - management - maintenance,
    occupancy: Math.round((nights / days) * 100),
    average: nights ? Math.round(gross / nights) : 0,
  };
}
export type MonthReport = ReturnType<typeof monthReport>;

/** The statement as CSV, which opens in Excel or Google Sheets. */
export function statementCsv(data: OwnerData, month: string) {
  const r = monthReport(data, month);
  const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const rows: (string | number)[][] = [
    ["Leona Properties owner statement (SAMPLE DATA)"],
    ["Owner", data.owner],
    ["Property", data.villa],
    ["Month", monthLabel(month)],
    [],
    ["Guest", "Channel", "Check-in", "Check-out", "Nights this month", "Income (LKR)", "Channel fee (LKR)"],
    ...r.lines.map((l) => [l.stay.guest, l.stay.channel ?? "", l.stay.checkIn, l.stay.checkOut, l.nights, l.gross, l.channelFee]),
    [],
    ["Booking income", r.gross],
    ["Channel fees", -r.channelFees],
    ["Management fee", -r.management],
    ...r.jobs.map((j) => [`${j.title} (${j.date})`, -j.cost]),
    ["Payout to owner", r.payout],
  ];
  return rows.map((row) => row.map(cell).join(",")).join("\r\n");
}
