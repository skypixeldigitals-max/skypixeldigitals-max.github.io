import type { MonthReport } from "./owner-stats";

/**
 * Sample data for the owner portal. Everything here is made up: no real owner,
 * villa, guest, price or fee. The types are what the pages need, so a live
 * source can replace `sampleOwner` without touching the components.
 *
 * Dates are ISO days (YYYY-MM-DD). checkOut is the morning the guest leaves,
 * so the last paid night is the day before it. Money is in LKR.
 */

export type Channel = "Airbnb" | "Booking.com" | "Direct";

export type Stay = {
  id: string;
  kind: "guest" | "owner";
  guest: string;
  guests: number;
  /** Null for the owner's own stays. */
  channel: Channel | null;
  checkIn: string;
  checkOut: string;
  nightly: number;
  /** Cancelled stays are kept for the record but hold no dates and earn nothing. */
  status: "confirmed" | "pending" | "cancelled";
  /** The day the booking was made. */
  bookedOn: string;
  /** "sync" came from the booking system; "leona" was typed in by the team. */
  source: "sync" | "leona";
  /** Written by the team, read by the owner. */
  remark?: string;
};

export type Job = {
  id: string;
  title: string;
  note: string;
  date: string;
  cost: number;
  state: "done" | "active" | "planned";
};

/** A planned visit to the villa. `findings` is filled in once it is done. */
export type Check = {
  id: string;
  title: string;
  covers: string;
  date: string;
  state: "booked" | "done";
  summary?: string;
  findings?: { item: string; result: "good" | "watch" | "fix"; note?: string }[];
};

/** Spending that waits for the owner's yes. */
export type Approval = {
  id: string;
  title: string;
  reason: string;
  cost: number;
  askedOn: string;
  answerBy: string;
  state: "waiting" | "approved" | "declined";
  answeredOn?: string;
  answerNote?: string;
};

export type Topic = "management" | "finance" | "maintenance";
export type Role = "owner" | "team";
/** `at` is local time, YYYY-MM-DDTHH:MM. */
export type Message = { id: string; topic: Topic; from: Role; text: string; at: string };
export type Update = { id: string; date: string; area: "Bookings" | "Upkeep" | "Money" | "General"; text: string };

export type OwnerData = {
  id: string;
  owner: string;
  villa: string;
  /** The day the portal treats as today. */
  today: string;
  /** Set on made-up villas, so the portal can say so. */
  sample?: boolean;
  /** Months the owner can page through, YYYY-MM. */
  firstMonth: string;
  lastMonth: string;
  /** Share of a booking kept by each channel, and Leona's share. Placeholders. */
  channelFee: Record<Channel, number>;
  managementFee: number;
  stays: Stay[];
  jobs: Job[];
  checks: Check[];
  approvals: Approval[];
  messages: Message[];
  updates: Update[];
  /** Locked months, by YYYY-MM. Each keeps its own copy of the figures, so later edits can't move them. */
  statements?: Record<string, { lockedOn: string; payOn: string; report: MonthReport }>;
  /** How many messages of each chat each side has already seen. */
  seen: Record<Role, Record<Topic, number>>;
};

/** Made-up days between booking and arrival, dealt out in turn. */
const LEAD = [34, 12, 58, 21, 75, 9, 41, 27, 66, 16];
let dealt = 0;
const day = (from: string, n: number) => new Date(Date.parse(`${from}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const bookedBefore = (checkIn: string) => {
  const made = day(checkIn, -LEAD[dealt++ % LEAD.length]);
  return made < "2026-12-27" ? made : "2026-12-27";
};

const g = (
  checkIn: string, checkOut: string, guest: string, guests: number, channel: Channel, nightly: number,
  status: Stay["status"] = "confirmed", remark?: string,
): Stay => ({
  id: checkIn, kind: "guest", guest, guests, channel, checkIn, checkOut, nightly, status, remark,
  bookedOn: bookedBefore(checkIn), source: channel === "Direct" ? "leona" : "sync",
});

const own = (checkIn: string, checkOut: string): Stay => ({
  id: checkIn, kind: "owner", guest: "Owner stay", guests: 2, channel: null, checkIn, checkOut, nightly: 0, status: "confirmed",
  bookedOn: bookedBefore(checkIn), source: "leona",
});

const sampleVilla: OwnerData = {
  id: "villa-1",
  owner: "Peter De Silva",
  villa: "Sample Villa",
  today: "2026-12-28",
  firstMonth: "2026-07",
  lastMonth: "2027-03",
  channelFee: { Airbnb: 0.15, "Booking.com": 0.15, Direct: 0 },
  managementFee: 0.2,
  stays: [
    g("2026-07-03", "2026-07-06", "Elena R.", 2, "Airbnb", 21000),
    g("2026-07-10", "2026-07-14", "Mark B.", 4, "Booking.com", 21000),
    g("2026-07-18", "2026-07-21", "Dilini W.", 5, "Direct", 20000),
    g("2026-07-25", "2026-07-28", "Hassan A.", 4, "Airbnb", 21000),
    g("2026-08-01", "2026-08-05", "Chloe B.", 2, "Airbnb", 22000),
    g("2026-08-08", "2026-08-12", "Arjun S.", 6, "Booking.com", 22000),
    g("2026-08-15", "2026-08-20", "Tom H.", 4, "Airbnb", 22000),
    g("2026-08-22", "2026-08-25", "Ruwan P.", 5, "Direct", 21000),
    g("2026-08-29", "2026-09-02", "Lena K.", 2, "Booking.com", 22000),
    g("2026-09-05", "2026-09-08", "Sofia L.", 3, "Airbnb", 20000),
    g("2026-09-12", "2026-09-16", "Ben C.", 4, "Booking.com", 20000),
    own("2026-09-19", "2026-09-22"),
    g("2026-09-26", "2026-09-29", "Amara J.", 4, "Direct", 19000),
    g("2026-10-02", "2026-10-06", "Yuki T.", 2, "Airbnb", 20000),
    g("2026-10-09", "2026-10-12", "Kasun F.", 6, "Direct", 19000),
    g("2026-10-17", "2026-10-20", "Ingrid N.", 2, "Booking.com", 20000),
    g("2026-10-23", "2026-10-27", "Omar S.", 5, "Airbnb", 21000),
    g("2026-10-30", "2026-11-02", "Grace L.", 3, "Booking.com", 22000),
    g("2026-11-06", "2026-11-10", "Marta V.", 2, "Airbnb", 25000),
    g("2026-11-13", "2026-11-18", "Daniel O.", 4, "Booking.com", 25000),
    g("2026-11-20", "2026-11-24", "Claire P.", 3, "Airbnb", 26000),
    g("2026-11-27", "2026-11-30", "Nuwan D.", 6, "Direct", 24000),
    g("2026-12-04", "2026-12-08", "Viktor E.", 2, "Airbnb", 30000),
    g("2026-12-11", "2026-12-15", "Priya M.", 4, "Booking.com", 31000, "confirmed", "Left early on the last morning. No issues."),
    g("2026-12-19", "2026-12-26", "Harris family", 6, "Direct", 38000, "confirmed", "Returning guests. Asked for the same dates next year."),
    g("2026-12-27", "2027-01-02", "Sarah T.", 5, "Airbnb", 42000, "confirmed", "Late check-in on the 27th. Cot set up in the second bedroom."),
    g("2027-01-04", "2027-01-09", "James K.", 2, "Booking.com", 36000, "confirmed", "Asked for an airport pickup."),
    g("2027-01-11", "2027-01-17", "Nina F.", 4, "Airbnb", 34000),
    g("2027-01-19", "2027-01-24", "Oliver W.", 3, "Direct", 32000),
    own("2027-01-25", "2027-01-28"),
    g("2027-01-29", "2027-02-03", "Anna L.", 4, "Airbnb", 34000),
    g("2027-02-05", "2027-02-12", "Paul G.", 2, "Booking.com", 34000),
    g("2027-02-14", "2027-02-19", "Rahul N.", 5, "Airbnb", 33000, "pending", "Waiting for the guest to confirm numbers."),
    g("2027-02-21", "2027-02-27", "Emma J.", 4, "Direct", 32000),
    g("2027-03-03", "2027-03-09", "Lucas M.", 3, "Airbnb", 30000),
    g("2027-03-13", "2027-03-18", "Hana Y.", 2, "Booking.com", 30000, "pending"),
  ],
  jobs: [
    { id: "j1", title: "Garden tidy before next arrival", note: "Lawn, hedges and driveway", date: "2027-01-03", cost: 0, state: "planned" },
    { id: "j2", title: "AC service, main bedroom", note: "Technician visit booked", date: "2027-01-10", cost: 0, state: "planned" },
    { id: "j3", title: "Water heater check", note: "Replacement part ordered", date: "2026-12-28", cost: 0, state: "active" },
    { id: "j4", title: "Deep clean", note: "Whole villa, before the 27 December arrival", date: "2026-12-26", cost: 12000, state: "done" },
    { id: "j5", title: "Pool service", note: "Chemical balance checked, filter cleaned", date: "2026-12-16", cost: 8500, state: "done" },
    { id: "j6", title: "Outdoor lights repaired", note: "Two fittings replaced", date: "2026-11-25", cost: 14200, state: "done" },
    { id: "j7", title: "Pool service", note: "Chemical balance checked", date: "2026-11-11", cost: 8500, state: "done" },
    { id: "j8", title: "Pool service", note: "Chemical balance checked", date: "2026-10-14", cost: 8500, state: "done" },
    { id: "j9", title: "Bathroom tap replaced", note: "Guest bathroom", date: "2026-09-17", cost: 9800, state: "done" },
    { id: "j10", title: "Pool service", note: "Chemical balance checked", date: "2026-08-13", cost: 8500, state: "done" },
    { id: "j11", title: "Pool service", note: "Chemical balance checked", date: "2026-07-15", cost: 8500, state: "done" },
  ],
  checks: [
    {
      id: "c1", title: "Full villa check", covers: "Pool, air conditioning, plumbing, electrics, garden and linen",
      date: "2027-01-10", state: "booked",
    },
    { id: "c2", title: "Mid-month visit", covers: "Pool, garden and cleaning standard", date: "2027-01-24", state: "booked" },
    {
      id: "c3", title: "Full villa check", covers: "Pool, air conditioning, plumbing, electrics, garden and linen",
      date: "2026-12-16", state: "done", summary: "The villa is in good shape. The water heater needs a new part, and one bedroom AC should be serviced soon.",
      findings: [
        { item: "Pool", result: "good" },
        { item: "Garden", result: "good" },
        { item: "Electrics", result: "good" },
        { item: "Linen and towels", result: "watch", note: "Six bath towels are wearing thin" },
        { item: "Air conditioning", result: "watch", note: "Main bedroom unit is cooling slowly" },
        { item: "Plumbing", result: "fix", note: "Water heater needs a new part" },
      ],
    },
  ],
  approvals: [
    {
      id: "a1", title: "Replace 12 bath towels", reason: "Six are wearing thin. Replacing the full set keeps them matching.",
      cost: 28500, askedOn: "2026-12-26", answerBy: "2027-01-03", state: "waiting",
    },
    {
      id: "a2", title: "Repaint the front gate", reason: "The sea air has started to lift the paint near the hinges.",
      cost: 19000, askedOn: "2026-12-27", answerBy: "2027-01-15", state: "waiting",
    },
    {
      id: "a3", title: "Water heater part", reason: "Found in the December check. Hot water still works in one bathroom.",
      cost: 16500, askedOn: "2026-12-17", answerBy: "2026-12-20", state: "approved", answeredOn: "2026-12-18",
    },
  ],
  messages: [
    { id: "m1", topic: "management", from: "owner", text: "Can we keep the last week of January free for us?", at: "2026-12-14T10:05" },
    { id: "m2", topic: "management", from: "team", text: "Done. 25 to 28 January is held for you on the calendar.", at: "2026-12-14T11:20" },
    { id: "m3", topic: "management", from: "team", text: "Sarah and family have checked in. All went smoothly.", at: "2026-12-27T21:40" },
    { id: "m4", topic: "finance", from: "team", text: "Your November statement is ready on the Statements page.", at: "2026-12-05T09:30" },
    { id: "m5", topic: "finance", from: "owner", text: "Received, thank you.", at: "2026-12-05T18:12" },
    { id: "m6", topic: "maintenance", from: "team", text: "The water heater part is ordered. We'll fit it as soon as it arrives.", at: "2026-12-19T15:02" },
    { id: "m7", topic: "maintenance", from: "owner", text: "Is there still hot water for the guests?", at: "2026-12-28T08:15" },
  ],
  updates: [
    { id: "u1", date: "2026-12-27", area: "Bookings", text: "Sarah T. checked in for 6 nights" },
    { id: "u2", date: "2026-12-26", area: "Upkeep", text: "Deep clean finished before the next arrival" },
    { id: "u3", date: "2026-12-19", area: "Upkeep", text: "Water heater part ordered" },
    { id: "u4", date: "2026-12-16", area: "Upkeep", text: "December full villa check completed" },
    { id: "u5", date: "2026-12-05", area: "Money", text: "November payout sent" },
  ],
  seen: {
    owner: { management: 2, finance: 2, maintenance: 2 },
    team: { management: 3, finance: 2, maintenance: 1 },
  },
};

const secondVilla: OwnerData = {
  ...sampleVilla,
  id: "villa-2",
  owner: "Second Owner",
  villa: "Second Sample Villa",
  stays: [
    g("2026-07-11", "2026-07-15", "Isla M.", 2, "Booking.com", 16000),
    g("2026-08-07", "2026-08-12", "Kavi J.", 3, "Airbnb", 17000),
    g("2026-09-18", "2026-09-21", "Peter L.", 2, "Booking.com", 15000),
    g("2026-10-09", "2026-10-13", "Zara H.", 4, "Airbnb", 16000),
    g("2026-11-05", "2026-11-11", "Colin T.", 2, "Booking.com", 18000),
    g("2026-11-20", "2026-11-23", "Tharushi E.", 4, "Direct", 17000),
    g("2026-12-10", "2026-12-15", "Maja K.", 2, "Airbnb", 22000),
    g("2026-12-22", "2026-12-27", "Fiona D.", 4, "Booking.com", 29000),
    g("2026-12-30", "2027-01-04", "Leo B.", 3, "Airbnb", 31000, "confirmed", "Vegetarian breakfast requested."),
    g("2027-01-15", "2027-01-20", "Amina S.", 2, "Booking.com", 25000),
    g("2027-02-10", "2027-02-16", "Jonas P.", 4, "Airbnb", 24000),
  ],
  jobs: [
    { id: "s1", title: "Pool pump inspection", note: "Making a faint noise", date: "2027-01-05", cost: 0, state: "planned" },
    { id: "s2", title: "Pool service", note: "Chemical balance checked", date: "2026-12-09", cost: 7500, state: "done" },
  ],
  checks: [
    { id: "sc1", title: "Full villa check", covers: "Pool, air conditioning, plumbing, electrics and garden", date: "2027-01-05", state: "booked" },
    {
      id: "sc2", title: "Full villa check", covers: "Pool, air conditioning, plumbing, electrics and garden", date: "2026-12-09", state: "done",
      summary: "No repairs needed. We are keeping an eye on the pool pump.",
      findings: [
        { item: "Garden", result: "good" },
        { item: "Plumbing", result: "good" },
        { item: "Pool", result: "watch", note: "Pump is slightly noisy" },
      ],
    },
  ],
  approvals: [],
  messages: [
    { id: "sm1", topic: "finance", from: "owner", text: "When will the December statement be ready?", at: "2026-12-27T16:30" },
  ],
  updates: [
    { id: "su1", date: "2026-12-27", area: "Bookings", text: "Fiona D. checked out" },
    { id: "su2", date: "2026-12-09", area: "Upkeep", text: "December full villa check completed" },
  ],
  seen: { owner: { management: 0, finance: 1, maintenance: 0 }, team: { management: 0, finance: 0, maintenance: 0 } },
};

/** The first villa is the one the owner side shows. */
export const samplePortal: OwnerData[] = [sampleVilla, secondVilla].map((v) => ({ ...v, sample: true }));
