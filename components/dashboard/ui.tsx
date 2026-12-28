import type { Stay } from "@/lib/owner-sample";
import { addMonths, monthLabel, stageOf } from "@/lib/owner-stats";

export const button =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors disabled:cursor-default disabled:opacity-40";
export const primary = `${button} bg-forest text-white hover:bg-forest-deep`;
export const secondary = `${button} border border-[#cfccc5] bg-white text-forest hover:bg-paper`;

export function Card({ title, action, children, className = "" }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-lg border border-rule bg-white ${className}`}>
      {title && (
        <div className="flex min-h-14 items-center justify-between gap-4 border-b border-rule px-5 py-2">
          <h2 className="text-base font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const TONES: Record<string, string> = {
  Confirmed: "bg-[#e4efe9] text-[#1d5a43]",
  "Staying now": "bg-forest text-white",
  Completed: "bg-[#eeece8] text-[#4b534e]",
  Pending: "bg-[#f6ecd6] text-[#6d5220]",
  "In progress": "bg-[#f6ecd6] text-[#6d5220]",
  Done: "bg-[#e4efe9] text-[#1d5a43]",
  Planned: "bg-[#eeece8] text-[#4b534e]",
  Good: "bg-[#e4efe9] text-[#1d5a43]",
  "Keep an eye on": "bg-[#f6ecd6] text-[#6d5220]",
  "Needs fixing": "bg-[#f8e4df] text-[#8c2f20]",
  "Waiting for answer": "bg-[#f6ecd6] text-[#6d5220]",
  Approved: "bg-[#e4efe9] text-[#1d5a43]",
  Declined: "bg-[#eeece8] text-[#4b534e]",
  Cancelled: "bg-[#f8e4df] text-[#8c2f20]",
  Final: "bg-[#e4efe9] text-[#1d5a43]",
  "Not final": "bg-[#f6ecd6] text-[#6d5220]",
};
export function Tag({ children }: { children: string }) {
  return <span className={`inline-block rounded px-2 py-1 text-xs font-semibold whitespace-nowrap ${TONES[children] ?? TONES.Planned}`}>{children}</span>;
}
export const StageTag = ({ stay, today }: { stay: Stay; today: string }) => <Tag>{stageOf(stay, today)}</Tag>;

export function MonthPicker({ month, first, last, onChange }: { month: string; first: string; last: string; onChange: (m: string) => void }) {
  const arrow = "grid h-11 w-11 cursor-pointer place-items-center text-forest hover:bg-paper disabled:cursor-default disabled:opacity-30";
  return (
    <div className="inline-flex items-center rounded-md border border-[#cfccc5] bg-white">
      <button type="button" aria-label="Previous month" disabled={month <= first} onClick={() => onChange(addMonths(month, -1))} className={arrow}>
        <Icon name="left" />
      </button>
      <span aria-live="polite" className="w-36 text-center text-sm font-semibold">{monthLabel(month)}</span>
      <button type="button" aria-label="Next month" disabled={month >= last} onClick={() => onChange(addMonths(month, 1))} className={arrow}>
        <Icon name="right" />
      </button>
    </div>
  );
}

const PATHS = {
  overview: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  bookings: "M5 7h14M5 12h14M5 17h9",
  statements: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5",
  upkeep: "M14.5 6.5a4 4 0 0 0-5.3 5.1L4 16.8 7.2 20l5.2-5.2a4 4 0 0 0 5.1-5.3l-2.6 2.6-2.5-.5-.5-2.5z",
  performance: "M5 20V11M12 20V4M19 20v-6",
  messages: "M4 5h16v11H10l-4 4v-4H4z",
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  details: "M4 7h9M17 7h3M4 17h3M11 17h9M13 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  more: "M5 7h14M5 12h14M5 17h14",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
};
export type IconName = keyof typeof PATHS;
export function Icon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
      <path d={PATHS[name]} />
    </svg>
  );
}

export const linkStyle = "inline-flex min-h-11 items-center text-sm font-semibold text-forest underline-offset-4 hover:underline";
export const input = "mt-1.5 block h-11 w-full rounded-md border border-[#b9b6af] bg-white px-3 text-base font-normal";
export function Field({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) {
  return <label className={`block text-sm font-medium ${className}`}>{label}{children}</label>;
}
export const Count = ({ n }: { n: number }) =>
  n ? <span className="grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-xs font-bold text-forest-deep">{n}<span className="sr-only"> new</span></span> : null;
