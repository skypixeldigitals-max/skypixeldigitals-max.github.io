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
  status: "confirmed" | "pending";
};

export type Job = {
  id: string;
  title: string;
  note: string;
  date: string;
  cost: number;
  state: "done" | "active" | "planned";
};

export type OwnerData = {
  owner: string;
  villa: string;
  /** The day the portal treats as today. */
  today: string;
  /** Months the owner can page through, YYYY-MM. */
  firstMonth: string;
  lastMonth: string;
  /** Share of a booking kept by each channel, and Leona's share. Placeholders. */
  channelFee: Record<Channel, number>;
  managementFee: number;
  stays: Stay[];
  jobs: Job[];
};

const g = (
  checkIn: string, checkOut: string, guest: string, guests: number, channel: Channel, nightly: number,
  status: Stay["status"] = "confirmed",
): Stay => ({ id: checkIn, kind: "guest", guest, guests, channel, checkIn, checkOut, nightly, status });

const own = (checkIn: string, checkOut: string): Stay => ({
  id: checkIn, kind: "owner", guest: "Owner stay", guests: 2, channel: null, checkIn, checkOut, nightly: 0, status: "confirmed",
});

export const sampleOwner: OwnerData = {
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
    g("2026-12-11", "2026-12-15", "Priya M.", 4, "Booking.com", 31000),
    g("2026-12-19", "2026-12-26", "Harris family", 6, "Direct", 38000),
    g("2026-12-27", "2027-01-02", "Sarah T.", 5, "Airbnb", 42000),
    g("2027-01-04", "2027-01-09", "James K.", 2, "Booking.com", 36000),
    g("2027-01-11", "2027-01-17", "Nina F.", 4, "Airbnb", 34000),
    g("2027-01-19", "2027-01-24", "Oliver W.", 3, "Direct", 32000),
    own("2027-01-25", "2027-01-28"),
    g("2027-01-29", "2027-02-03", "Anna L.", 4, "Airbnb", 34000),
    g("2027-02-05", "2027-02-12", "Paul G.", 2, "Booking.com", 34000),
    g("2027-02-14", "2027-02-19", "Rahul N.", 5, "Airbnb", 33000, "pending"),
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
};
