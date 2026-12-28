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

/* ---------- Made-up villas from here down ---------- */

const TODAY = "2026-12-28";
const day = (from: string, n: number) => new Date(Date.parse(`${from}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const between = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/** The same seed always deals the same numbers, so the sample never changes by itself. */
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** First names and surnames that belong together, by where south coast guests travel from. */
const PEOPLE: [string, string][] = [
  ["Hannah Oliver Charlotte Jack Imogen George Freya Callum", "Whitmore Ashdown Pemberton Hargreaves Lockwood Bexley Thornbury Marsden"],
  ["Lena Jonas Katharina Felix Annika Moritz Greta Tobias", "Brandner Hofmeier Lindauer Kesselring Vogtmann Reuter Steinbach Altmann"],
  ["Camille Hugo Margaux Antoine Elise Baptiste Lucie Romain", "Delacourt Marchetaux Beaulieu Fontanel Rousselin Garnaud Vasseur Morvan"],
  ["Sanne Bram Fleur Daan Maartje Ruben Lotte Thijs", "Van Leeuwen Verhoeven Dekkers Hoekstra Brouwer Zijlstra Kuipers Postma"],
  ["Astrid Emil Ingrid Magnus Signe Lars Maja Oskar", "Lindqvist Halvorsen Bergstrand Nygaard Sandvik Ekholm Dahlberg Thorsen"],
  ["Matilda Lachlan Georgia Hamish Tahlia Angus Bronte Mitchell", "Fairweather Kingsley Drummond Calloway Rutherglen Haywood Tennant Broadbent"],
  ["Ananya Rohan Meera Karthik Ishita Vikram Nandini Aditya", "Raghunathan Deshmukh Bhattacharya Kulkarni Venkatesan Malhotra Chaudhary Iyengar"],
  ["Dilhani Kasun Sanduni Ruwan Ishara Chamath Nethmi Tharindu", "Gunawardena Senanayake Karunaratne Ranasinghe Weerakoon Amarasekara Liyanage Dissanayake"],
  ["Giulia Matteo Chiara Lorenzo Elena Pablo Lucia Andres", "Bellandi Moretto Casarini Ferrante Navarro Echevarria Santoro Valverde"],
  ["Layla Omar Noor Khalid Yasmin Faisal Rania Tariq", "Al-Harbi Al-Mansoor Haddad Khoury Al-Suwaidi Nasser Barakat Al-Farsi"],
  ["Yuki Haruto Aiko Kenji Mina Daichi Emi Sota", "Kobayashi Morikawa Hashimoto Nishimura Okabe Fujimori Sakamoto Takeda"],
];
const surnames = (list: string) => list.replace("Van Leeuwen", "Van_Leeuwen").split(" ").map((s) => s.replace("_", " "));
const used = new Set<string>();

/** What a night costs through the year: Christmas is the peak, May and June the quietest. */
const season = (date: string) => {
  const md = date.slice(5);
  if (md >= "12-20" || md <= "01-04") return 1.55;
  return [1.25, 1.25, 1.15, 1.05, 0.72, 0.7, 0.9, 0.95, 0.76, 0.78, 0.95, 1.1][Number(md.slice(0, 2)) - 1];
};
const busy = (date: string) => [0.86, 0.86, 0.8, 0.72, 0.46, 0.44, 0.62, 0.68, 0.5, 0.52, 0.68, 0.8][Number(date.slice(5, 7)) - 1];

const g = (
  checkIn: string, checkOut: string, guest: string, guests: number, channel: Channel, nightly: number, bookedOn: string,
  remark?: string, status: Stay["status"] = "confirmed",
): Stay => ({
  id: checkIn, kind: "guest", guest, guests, channel, checkIn, checkOut, nightly, status, remark, bookedOn,
  source: channel === "Direct" ? "leona" : "sync",
});
const own = (checkIn: string, checkOut: string, bookedOn: string): Stay => ({
  id: checkIn, kind: "owner", guest: "Owner stay", guests: 2, channel: null, checkIn, checkOut, nightly: 0, status: "confirmed", bookedOn, source: "leona",
});

const REMARKS = [
  "Asked for an airport pickup from Katunayake.", "Returning guests, second stay with us.", "Early check-in agreed for 11 am.",
  "Vegetarian breakfasts.", "Cot set up in the second bedroom.", "Left the villa spotless. Five-star review.",
  "Booked a private chef for one evening.", "Late check-out until 1 pm agreed.", "Celebrating an anniversary. Flowers left in the room.",
  "Surf lessons booked for three of them.", "Asked for the pool fence for a toddler.", "Whale watching trip arranged.",
];

type Plan = { seed: number; first: string; rate: number; sleeps: number; fill: number; channels: [Channel, number][]; fixed: Stay[] };

/** Fills the calendar around the stays written by hand, thinning out further ahead as a real calendar does. */
function calendar({ seed, first, rate, sleeps, fill, channels, fixed }: Plan): Stay[] {
  const roll = dice(seed);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(roll() * list.length)];
  const name = (): string => {
    const [firsts, lasts] = pick(PEOPLE);
    const n = `${pick(firsts.split(" "))} ${pick(surnames(lasts))}`;
    if (used.has(n)) return name();
    used.add(n);
    return n;
  };
  const remarks = [...REMARKS].sort(() => roll() - 0.5);
  const stays = [...fixed];
  let at = day(`${first}-01`, 1 + Math.floor(roll() * 3));
  while (at < "2027-08-20") {
    const nights = pick([3, 3, 4, 4, 5, 5, 6, 7]);
    const out = day(at, nights);
    const hit = fixed.find((s) => s.status !== "cancelled" && s.checkIn < out && at < s.checkOut);
    if (hit) { at = day(hit.checkOut, 1); continue; }
    const ahead = between(TODAY, at);
    if (ahead < 25 || roll() > Math.min(0.93, (ahead - 10) / 170)) {
      let r = roll();
      const channel = channels.find(([, share]) => (r -= share) < 0)?.[0] ?? "Airbnb";
      const lead = Math.max(ahead > 0 ? ahead + 1 + Math.floor(roll() * 40) : 0, pick([6, 11, 17, 23, 31, 38, 46, 57, 72, 95]));
      const price = rate * season(at) * (channel === "Direct" ? 0.93 : 1) * (0.96 + roll() * 0.08);
      const note = ahead < 45 && roll() < 0.22 ? remarks.pop() : undefined;
      stays.push(g(at, out, name(), Math.max(2, Math.ceil(sleeps * (0.35 + roll() * 0.65))), channel, Math.round(price / 500) * 500, day(at, -lead), note));
    }
    const free = nights * (1 / Math.min(0.95, busy(at) * fill) - 1);
    at = day(out, Math.round(free * (0.5 + roll())));
  }
  return stays.sort((a, b) => a.checkIn.localeCompare(b.checkIn));
}

const done = (id: string, date: string, title: string, note: string, cost: number): Job => ({ id, title, note, date, cost, state: "done" });
const plan = (id: string, date: string, title: string, note: string, state: Job["state"] = "planned"): Job => ({ id, title, note, date, cost: 0, state });
/** The visits that repeat: the pool every month, air conditioning every quarter. */
const routine = (first: string, pool: number, units: number): Job[] => {
  const list: Job[] = [];
  for (let m = 0; m < 12; m++) {
    const month = `2026-${String(m + 1).padStart(2, "0")}`;
    if (month < first) continue;
    list.push(done(`pool-${month}`, `${month}-${11 + (m % 4)}`, "Pool service", m % 3 ? "Water balanced, filter cleaned" : "Water balanced, tiles scrubbed", pool));
    if (m % 3 === 1) list.push(done(`ac-${month}`, `${month}-19`, "Air conditioning service", `${units} units cleaned and gas checked`, units * 4500));
  }
  return list;
};
const COVERS = "Pool, air conditioning, plumbing, electrics, garden and linen";
type Finding = NonNullable<Check["findings"]>[number];
const good = (...items: string[]): Finding[] => items.map((item) => ({ item, result: "good" }));
const visit = (date: string, summary: string, findings: Finding[]): Check => ({ id: `check-${date}`, title: "Full villa check", covers: COVERS, date, state: "done", summary, findings });
const booked = (date: string, title = "Full villa check", covers = COVERS): Check => ({ id: `check-${date}`, title, covers, date, state: "booked" });

type Talk = [Topic, Role, string, string];
type Story = Omit<Plan, "first"> & Pick<OwnerData, "id" | "owner" | "villa" | "jobs" | "checks" | "approvals"> & {
  from: string; pool: number; units: number; talk: Talk[]; news: [string, Update["area"], string][];
  /** New messages each side hasn't opened yet. */
  unseen: Record<Role, Partial<Record<Topic, number>>>;
};
const TOPICS: Topic[] = ["management", "finance", "maintenance"];

function villa({ id, owner, villa, jobs, checks, approvals, from, pool, units, talk, news, unseen, ...rest }: Story): OwnerData {
  const stays = calendar({ ...rest, first: from });
  const recent = stays.filter((s) => s.kind === "guest" && s.status === "confirmed").flatMap((s): Omit<Update, "id">[] => [
    { date: s.checkIn, area: "Bookings", text: `${s.guest} checked in for ${between(s.checkIn, s.checkOut)} nights` },
    { date: s.checkOut, area: "Bookings", text: `${s.guest} checked out` },
  ]).filter((u) => u.date < TODAY && u.date > day(TODAY, -21));
  const seen = (role: Role) => Object.fromEntries(TOPICS.map((t) => [t, talk.filter((m) => m[0] === t).length - (unseen[role][t] ?? 0)])) as Record<Topic, number>;
  return {
    id, owner, villa, today: TODAY, sample: true, firstMonth: from, lastMonth: "2027-12",
    channelFee: { Airbnb: 0.15, "Booking.com": 0.15, Direct: 0 }, managementFee: 0.2,
    stays, approvals, checks,
    jobs: [...jobs, ...routine(from, pool, units)].sort((a, b) => b.date.localeCompare(a.date)),
    messages: talk.map(([topic, who, at, text], i) => ({ id: `m${i + 1}`, topic, from: who, text, at })),
    updates: [...news.map(([date, area, text]) => ({ date, area, text })), ...recent]
      .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14).map((u, i) => ({ id: `u${i + 1}`, ...u })),
    seen: { owner: seen("owner"), team: seen("team") },
  };
}

/** The first villa is the one the owner login shows. */
export const samplePortal: OwnerData[] = [
  villa({
    id: "villa-1", villa: "Kadol House, Ahangama", owner: "Nadia & Marc Perera",
    seed: 41, from: "2026-01", rate: 74000, sleeps: 8, fill: 1.04, pool: 14500, units: 5,
    channels: [["Airbnb", 0.46], ["Booking.com", 0.29], ["Direct", 0.25]],
    fixed: [
      own("2026-05-14", "2026-05-20", "2026-03-02"),
      own("2026-09-18", "2026-09-23", "2026-07-11"),
      g("2026-12-05", "2026-12-10", "Sophie Aldercott", 4, "Airbnb", 82000, "2026-10-19", "Left a five-star review. Loved the breakfast on the veranda."),
      g("2026-12-12", "2026-12-17", "Matthias Reinholt", 6, "Booking.com", 80000, "2026-11-08"),
      g("2026-12-19", "2026-12-26", "The Whitcombe family", 8, "Direct", 108000, "2026-08-23", "Second Christmas here. Asked to hold the same week next year."),
      g("2026-12-27", "2027-01-03", "Isabelle Fournier", 7, "Airbnb", 118000, "2026-09-14", "Arrived 9.40 pm. Private chef booked for New Year’s Eve."),
      g("2027-01-05", "2027-01-11", "Daniel Okonjo", 4, "Booking.com", 94000, "2026-11-02", "Airport pickup from Katunayake, landing 6.15 am."),
      g("2027-01-13", "2027-01-19", "Emma & Lukas Baumgart", 5, "Airbnb", 92500, "2026-10-27"),
      g("2027-01-20", "2027-01-24", "Priyanka Seneviratne", 8, "Direct", 86000, "2026-12-06", "Family birthday on the 22nd. Cake ordered from Galle."),
      own("2027-01-25", "2027-01-30", "2026-12-14"),
      g("2027-02-01", "2027-02-08", "Noah Kristiansen", 6, "Airbnb", 93500, "2026-11-19"),
      g("2027-02-10", "2027-02-15", "Aisha Rahmani", 4, "Booking.com", 91000, "2026-12-21", "Waiting for the guest to confirm numbers.", "pending"),
    ],
    jobs: [
      plan("j1", "2027-01-04", "Garden tidy before the next arrival", "Lawn, hedges and the path to the lagoon"),
      plan("j2", "2027-01-12", "Teak deck oiling", "Between guests, dry by the evening"),
      plan("j3", "2026-12-28", "Water heater, upstairs bathroom", "New element arrived. Electrician on site today", "active"),
      done("j4", "2026-12-26", "Deep clean", "Whole villa, before the 27 December arrival", 22000),
      done("j5", "2026-11-24", "Outdoor lights repaired", "Four fittings on the pool path replaced", 31500),
      done("j6", "2026-10-08", "Roof tiles reset", "Checked after the heavy rain, no leaks inside", 46000),
      done("j7", "2026-08-27", "Mattress replaced, twin room", "One of the two had started to sag", 68000),
      done("j8", "2026-06-10", "Exterior repaint, sea side", "Done in the quiet season", 185000),
      done("j9", "2026-04-22", "Kitchen tap replaced", "Slow leak under the sink", 17800),
      done("j10", "2026-02-25", "Garden irrigation repaired", "Split pipe near the gate", 12400),
    ],
    checks: [
      booked("2027-01-12"), booked("2027-01-24", "Pre-arrival visit", "Pool, garden and linen, before your own stay"),
      visit("2026-12-18", "The villa is in very good shape for the season. The upstairs water heater needs a new element, and the towels are due for a change.", [
        ...good("Pool", "Garden", "Electrics", "Air conditioning"),
        { item: "Linen and towels", result: "watch", note: "Eight bath towels are wearing thin" },
        { item: "Plumbing", result: "fix", note: "Upstairs water heater needs a new element" },
      ]),
      visit("2026-11-11", "All good apart from four outdoor lights, now booked for repair.", [
        ...good("Pool", "Air conditioning", "Plumbing", "Garden", "Linen and towels"),
        { item: "Electrics", result: "fix", note: "Four lights on the pool path have failed" },
      ]),
      visit("2026-10-07", "Heavy rain moved a few roof tiles. No water came inside.", [
        ...good("Pool", "Plumbing", "Electrics", "Linen and towels"),
        { item: "Roof", result: "fix", note: "Six tiles have slipped on the lagoon side" },
        { item: "Garden", result: "watch", note: "Lawn is recovering after the rain" },
      ]),
    ],
    approvals: [
      { id: "a1", title: "Replace 16 bath towels", reason: "Eight are wearing thin. Replacing the full set keeps them matching.", cost: 54400, askedOn: "2026-12-26", answerBy: "2027-01-04", state: "waiting" },
      { id: "a2", title: "Repaint the front gate", reason: "The sea air has started to lift the paint near the hinges.", cost: 38000, askedOn: "2026-12-27", answerBy: "2027-01-15", state: "waiting" },
      { id: "a3", title: "Water heater element", reason: "Found in the December check. The other three bathrooms still have hot water.", cost: 24500, askedOn: "2026-12-18", answerBy: "2026-12-21", state: "approved", answeredOn: "2026-12-19", answerNote: "Yes please, before New Year if you can." },
      { id: "a4", title: "Outdoor sound system", reason: "Several guests have asked. It would be fixed under the veranda roof.", cost: 142000, askedOn: "2026-11-12", answerBy: "2026-11-30", state: "declined", answeredOn: "2026-11-15", answerNote: "Let’s keep the evenings quiet for the neighbours." },
    ],
    talk: [
      ["management", "owner", "2026-12-14T10:05", "We’re flying in at the end of January. Can you keep the 25th to the 30th free for us?"],
      ["management", "team", "2026-12-14T11:20", "Done. 25 to 30 January is held for you on the calendar. Shall we stock the kitchen?"],
      ["management", "owner", "2026-12-14T11:46", "Yes please, the usual. And some king coconuts."],
      ["management", "team", "2026-12-26T12:30", "The Whitcombes have checked out. They left a lovely note and want the same week next Christmas."],
      ["management", "team", "2026-12-27T21:52", "Isabelle and her family arrived at 9.40 pm. Dinner was ready and everyone is settled in."],
      ["finance", "team", "2026-12-05T09:30", "Your November statement is final and the payout has been sent."],
      ["finance", "owner", "2026-12-05T18:12", "Received, thank you. Good month!"],
      ["maintenance", "team", "2026-12-19T15:02", "Thanks for the quick yes. The heater element is ordered from Galle."],
      ["maintenance", "team", "2026-12-28T08:40", "The element has arrived. The electrician is fitting it this morning while the guests are at the beach."],
      ["maintenance", "owner", "2026-12-28T08:58", "Perfect timing. Let me know once it’s working."],
    ],
    unseen: { owner: { management: 1 }, team: { maintenance: 1 } },
    news: [
      ["2026-12-28", "Upkeep", "Water heater element arrived, fitting today"],
      ["2026-12-26", "Upkeep", "Deep clean finished before the New Year guests"],
      ["2026-12-18", "Upkeep", "December full villa check completed"],
      ["2026-12-05", "Money", "November payout sent"],
    ],
  }),
  villa({
    id: "villa-2", villa: "Karapincha House, Weligama", owner: "Suresh Abeywickrama",
    seed: 77, from: "2026-03", rate: 46000, sleeps: 6, fill: 1, pool: 11000, units: 3,
    channels: [["Airbnb", 0.58], ["Booking.com", 0.3], ["Direct", 0.12]],
    fixed: [
      own("2026-08-28", "2026-09-01", "2026-06-20"),
      g("2026-12-22", "2026-12-28", "Annelies Vermeer", 5, "Booking.com", 71000, "2026-10-03", "Taxi to the airport booked for 11 am."),
      g("2026-12-29", "2027-01-04", "Ravi Subramanian", 6, "Airbnb", 73500, "2026-09-29", "Arriving at 3 pm. Vegetarian breakfasts."),
      g("2027-01-07", "2027-01-12", "Clara Winterbourne", 2, "Airbnb", 57500, "2026-11-23"),
    ],
    jobs: [
      plan("j1", "2026-12-29", "Turnover clean", "Between the 28 December check-out and the next arrival"),
      plan("j2", "2027-01-05", "Pool pump inspection", "Making a faint noise in the evenings"),
      done("j3", "2026-12-15", "Surfboard rack fitted", "Holds six boards, by the outdoor shower", 26500),
      done("j4", "2026-10-21", "Gutter cleaning", "Whole roof, after the monsoon", 9500),
      done("j5", "2026-07-02", "Bathroom regrouting", "Both upstairs bathrooms", 41000),
    ],
    checks: [
      booked("2027-01-05"),
      visit("2026-12-09", "No repairs needed. We are keeping an ear on the pool pump.", [
        ...good("Garden", "Plumbing", "Air conditioning", "Electrics", "Linen and towels"),
        { item: "Pool", result: "watch", note: "Pump is slightly noisy at night" },
      ]),
      visit("2026-11-10", "Everything is in order.", good("Pool", "Garden", "Plumbing", "Air conditioning", "Electrics", "Linen and towels")),
    ],
    approvals: [
      { id: "a1", title: "Two new pool loungers", reason: "The fabric on two has torn. The frames can’t be repaired.", cost: 62000, askedOn: "2026-12-23", answerBy: "2027-01-06", state: "waiting" },
    ],
    talk: [
      ["management", "team", "2026-12-15T16:10", "The surfboard rack is up. Guests have already started using it."],
      ["management", "owner", "2026-12-15T19:25", "Looks great in the photo, thanks."],
      ["finance", "team", "2026-12-05T09:42", "Your November statement is final and the payout has been sent."],
      ["finance", "owner", "2026-12-27T16:30", "When will the December statement be ready?"],
    ],
    unseen: { owner: {}, team: { finance: 1 } },
    news: [["2026-12-15", "Upkeep", "Surfboard rack fitted by the outdoor shower"], ["2026-12-09", "Upkeep", "December full villa check completed"], ["2026-12-05", "Money", "November payout sent"]],
  }),
  villa({
    id: "villa-3", villa: "Muthu Point, Tangalle", owner: "Henrik & Johanna Solberg",
    seed: 129, from: "2026-01", rate: 112000, sleeps: 10, fill: 0.92, pool: 19500, units: 7,
    channels: [["Airbnb", 0.34], ["Booking.com", 0.26], ["Direct", 0.4]],
    fixed: [
      own("2026-02-08", "2026-02-18", "2025-11-05"),
      own("2026-07-18", "2026-07-28", "2026-04-16"),
      g("2026-12-20", "2026-12-30", "The Castellano family", 10, "Direct", 172000, "2026-07-08", "Full staff for the stay. Turtle walk at Rekawa on the 29th."),
      g("2026-12-31", "2027-01-05", "Benedict Harrowgate", 9, "Direct", 176000, "2026-08-30", "New Year group. Beach dinner for nine on the 31st."),
      g("2027-01-08", "2027-01-15", "Yasmine El-Tayeb", 8, "Airbnb", 141000, "2026-10-12"),
    ],
    jobs: [
      plan("j1", "2026-12-30", "Same-day turnover", "Extra team of three for the New Year arrival"),
      plan("j2", "2027-01-06", "Generator service", "Yearly service and oil change"),
      done("j3", "2026-12-17", "Beach steps repaired", "Two stone steps reset after high tides", 58000),
      done("j4", "2026-09-09", "Pool pavilion re-thatched", "New cadjan roof, done in the quiet season", 236000),
      done("j5", "2026-05-20", "Termite treatment", "Yearly treatment, whole property", 74000),
    ],
    checks: [
      booked("2027-01-06"),
      visit("2026-12-16", "Ready for the holidays. The beach steps were reset the day after this visit.", [
        ...good("Pool", "Garden", "Plumbing", "Air conditioning", "Electrics", "Linen and towels"),
        { item: "Beach steps", result: "fix", note: "Two steps are loose after the high tides" },
      ]),
      visit("2026-11-17", "All in order. The generator is due its yearly service in January.", [
        ...good("Pool", "Garden", "Plumbing", "Air conditioning", "Linen and towels"),
        { item: "Generator", result: "watch", note: "Service due in January" },
      ]),
    ],
    approvals: [
      { id: "a1", title: "Generator service", reason: "Yearly service, with oil and filters.", cost: 48500, askedOn: "2026-12-11", answerBy: "2026-12-20", state: "approved", answeredOn: "2026-12-12" },
    ],
    talk: [
      ["management", "owner", "2026-12-20T17:15", "Did the Castellanos arrive all right?"],
      ["management", "team", "2026-12-20T18:02", "They did, all ten of them. The children were in the pool within five minutes."],
      ["management", "team", "2026-12-27T10:20", "The beach dinner for the 31st is confirmed: nine guests, seafood menu, tables set by 7 pm."],
      ["finance", "team", "2026-12-05T09:55", "Your November statement is final and the payout has been sent."],
      ["maintenance", "team", "2026-12-17T14:35", "The two loose beach steps are fixed and safe to use."],
      ["maintenance", "owner", "2026-12-17T20:10", "Thank you, quick work."],
    ],
    unseen: { owner: { management: 1 }, team: {} },
    news: [["2026-12-27", "Bookings", "New Year’s Eve beach dinner confirmed"], ["2026-12-17", "Upkeep", "Beach steps repaired"], ["2026-12-16", "Upkeep", "December full villa check completed"], ["2026-12-05", "Money", "November payout sent"]],
  }),
  villa({
    id: "villa-4", villa: "Rampe House, Unawatuna", owner: "Shehani Cooray",
    seed: 203, from: "2026-07", rate: 38500, sleeps: 4, fill: 1.06, pool: 9500, units: 2,
    channels: [["Airbnb", 0.64], ["Booking.com", 0.26], ["Direct", 0.1]],
    fixed: [
      g("2026-12-18", "2026-12-23", "Gareth Pendleton", 2, "Booking.com", 55000, "2026-11-14"),
      g("2026-12-24", "2027-01-02", "Marlene & Pieter Oosthuizen", 4, "Airbnb", 61000, "2026-09-05", "Honeymoon, then joined by their parents from the 28th."),
      g("2027-01-04", "2027-01-08", "Tomoko Ishiguro", 2, "Airbnb", 48500, "2026-12-02", "Galle Fort walking tour arranged."),
    ],
    jobs: [
      plan("j1", "2027-01-03", "Window screens replaced", "Two bedrooms, between guests"),
      done("j2", "2026-12-08", "Wi-Fi upgraded", "Fibre line and a second router upstairs", 29500),
      done("j3", "2026-08-05", "New listing photos", "Full day shoot, inside and out", 55000),
    ],
    checks: [
      booked("2027-01-09"),
      visit("2026-12-10", "In good shape. Two window screens need replacing.", [
        ...good("Pool", "Garden", "Plumbing", "Air conditioning", "Electrics", "Linen and towels"),
        { item: "Window screens", result: "fix", note: "Small tears in two bedrooms" },
      ]),
    ],
    approvals: [
      { id: "a1", title: "Window screens, two bedrooms", reason: "Small tears let mosquitoes in.", cost: 18500, askedOn: "2026-12-10", answerBy: "2026-12-18", state: "approved", answeredOn: "2026-12-10" },
    ],
    talk: [
      ["management", "team", "2026-12-08T13:20", "The fibre line is in. Speeds are about ten times what they were."],
      ["management", "owner", "2026-12-08T13:48", "Finally! Can we mention that in the listing?"],
      ["management", "team", "2026-12-08T14:05", "Already added, with a note about the desk upstairs."],
      ["finance", "team", "2026-12-05T10:04", "Your November statement is final and the payout has been sent."],
    ],
    unseen: { owner: { }, team: {} },
    news: [["2026-12-10", "Upkeep", "December full villa check completed"], ["2026-12-08", "Upkeep", "Wi-Fi upgraded to fibre"], ["2026-12-05", "Money", "November payout sent"]],
  }),
  villa({
    id: "villa-5", villa: "Villa Hirumal, Hikkaduwa", owner: "Ayesha Marikkar",
    seed: 318, from: "2026-10", rate: 52000, sleeps: 6, fill: 0.9, pool: 12000, units: 4,
    channels: [["Airbnb", 0.55], ["Booking.com", 0.35], ["Direct", 0.1]],
    fixed: [
      g("2026-12-21", "2026-12-27", "Joaquin Belmonte", 5, "Airbnb", 78000, "2026-11-01"),
      g("2026-12-30", "2027-01-05", "Ottilie Hammarberg", 6, "Booking.com", 81500, "2026-11-09", "Arriving by car from Colombo, around 4 pm."),
      g("2027-01-09", "2027-01-14", "Farhan Qureshi", 4, "Direct", 60500, "2026-12-22", "Waiting for the deposit.", "pending"),
    ],
    jobs: [
      plan("j1", "2026-12-29", "Bedroom fan repair", "Wobbling on the top speed"),
      done("j2", "2026-10-06", "Set-up before first guests", "Linen, kitchenware, welcome books and key safe", 164000),
    ],
    checks: [
      booked("2027-01-07"),
      visit("2026-12-11", "Settling in well after the first two months of guests.", [
        ...good("Pool", "Plumbing", "Air conditioning", "Electrics", "Linen and towels"),
        { item: "Garden", result: "watch", note: "New hedge needs daily watering until it takes" },
      ]),
    ],
    approvals: [
      { id: "a1", title: "Back-up battery for the Wi-Fi", reason: "Keeps guests online during short power cuts.", cost: 32000, askedOn: "2026-12-24", answerBy: "2027-01-08", state: "waiting" },
    ],
    talk: [
      ["management", "team", "2026-12-27T12:15", "Joaquin’s family has checked out. They’ve already left a five-star review, your sixth."],
      ["management", "owner", "2026-12-27T19:40", "Amazing! How do January bookings look?"],
      ["finance", "team", "2026-12-05T10:11", "Your second statement is ready, and the November payout has been sent."],
    ],
    unseen: { owner: {}, team: { management: 1 } },
    news: [["2026-12-24", "Upkeep", "Your approval is needed for a Wi-Fi back-up battery"], ["2026-12-11", "Upkeep", "December full villa check completed"], ["2026-12-05", "Money", "November payout sent"]],
  }),
];
