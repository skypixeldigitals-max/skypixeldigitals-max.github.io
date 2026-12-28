"use client";

import { useState } from "react";
import type { Channel, Stay } from "@/lib/owner-sample";
import { CHANNELS, clashOf, dateFull, dateLabel, lkr, lockedBy, logged, monthLabel, newId, nightsOf, plural, totalOf } from "@/lib/owner-stats";
import { PageHead, type ViewProps } from "./OwnerPortal";
import { Field, input, linkStyle, primary, secondary, StageTag } from "./ui";

const FILTERS = ["Upcoming", "Past", "All"] as const;

export function Bookings({ data, role, update }: ViewProps) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Upcoming");
  const [channel, setChannel] = useState("");
  const [form, setForm] = useState<Stay | "new" | null>(null);
  const team = role === "team";
  const past = filter === "Past";
  const rows = data.stays
    .filter((s) => s.kind === "guest" && (!channel || s.channel === channel))
    .filter((s) => filter === "All" || (past ? s.checkOut <= data.today : s.checkOut > data.today));
  // Upcoming reads soonest first; anything with history reads newest first.
  if (filter !== "Upcoming") rows.reverse();

  const cell = "px-4 py-4 align-top";
  return (
    <div>
      <PageHead title="Bookings">
        {team && <button type="button" aria-expanded={form === "new"} onClick={() => setForm(form === "new" ? null : "new")} className={primary}>Add a booking</button>}
      </PageHead>
      {form && <BookingForm key={form === "new" ? form : form.id} stay={form === "new" ? null : form} data={data} update={update} onClose={() => setForm(null)} />}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label="Show" className="inline-flex rounded-md border border-[#cfccc5] bg-white p-1">
          {FILTERS.map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={`min-h-10 cursor-pointer rounded px-4 text-sm font-semibold ${filter === f ? "bg-forest text-white" : "text-forest hover:bg-paper"}`}>{f}</button>
          ))}
        </div>
        <label className="flex items-center gap-3 text-sm font-medium">
          Channel
          <select value={channel} onChange={(e) => setChannel(e.target.value)} className="h-11 rounded-md border border-[#cfccc5] bg-white px-3 text-base">
            <option value="">All</option>
            {CHANNELS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
      </div>
      <p aria-live="polite" className="mb-3 text-sm text-muted">{plural(rows.length, "booking")}</p>

      <div className="overflow-hidden rounded-lg border border-rule bg-white">
        <table className="w-full text-left text-sm max-xl:hidden">
          <thead className="border-b border-rule text-muted">
            <tr>{["Guest", "Dates", "Nights", "Channel", "Status", "Total", "Remarks"].map((h) => <th key={h} scope="col" className={`px-4 py-3 font-medium ${h === "Total" ? "text-right" : ""}`}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.map((s) => (
              <tr key={s.id}>
                <th scope="row" className={`${cell} font-semibold`}>{s.guest}<span className="mt-1 block font-normal whitespace-nowrap text-muted">{plural(s.guests, "guest")}</span>{team && <Edit stay={s} onClick={() => setForm(s)} />}</th>
                <td className={`${cell} whitespace-nowrap`}>{dateLabel(s.checkIn)} – {dateFull(s.checkOut)}<span className="mt-1 block text-muted">Booked {dateLabel(s.bookedOn)}</span></td>
                <td className={cell}>{nightsOf(s)}</td>
                <td className={cell}>{s.channel}{team && <Source stay={s} />}</td>
                <td className={cell}><StageTag stay={s} today={data.today} /></td>
                <td className={`${cell} text-right font-semibold whitespace-nowrap tabular-nums`}>{lkr(totalOf(s))}</td>
                <td className={`${cell} w-[26%]`}><Remark stay={s} team={team} update={update} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="divide-y divide-rule xl:hidden">
          {rows.map((s) => (
            <li key={s.id} className="p-4 text-sm">
              <div className="flex items-center justify-between gap-4"><p className="text-base font-semibold">{s.guest}</p><StageTag stay={s} today={data.today} /></div>
              <p className="mt-1 text-muted">{dateLabel(s.checkIn)} – {dateFull(s.checkOut)} · {plural(nightsOf(s), "night")}</p>
              <div className="mt-2 flex items-center justify-between gap-4"><p className="text-muted">{s.channel} · {plural(s.guests, "guest")}</p><p className="font-semibold tabular-nums">{lkr(totalOf(s))}</p></div>
              {(s.remark || team) && <div className="mt-3 border-t border-rule pt-3"><Remark stay={s} team={team} update={update} /></div>}
              {team && <Edit stay={s} onClick={() => setForm(s)} />}
            </li>
          ))}
        </ul>
        {!rows.length && <p className="p-8 text-center text-sm text-muted">No bookings match. Try another channel.</p>}
      </div>
    </div>
  );
}

const Edit = ({ stay, onClick }: { stay: Stay; onClick: () => void }) => (
  <button type="button" onClick={onClick} className={`${linkStyle} cursor-pointer whitespace-nowrap`}>Edit or cancel<span className="sr-only"> {stay.guest}’s booking</span></button>
);

const Source = ({ stay }: { stay: Stay }) => <span className="mt-1 block text-muted">{stay.source === "sync" ? "Synced" : "Added by Leona"}</span>;

function Remark({ stay, team, update }: { stay: Stay; team: boolean } & Pick<ViewProps, "update">) {
  const [editing, setEditing] = useState(false);
  if (!team) return stay.remark ? <p>{stay.remark}</p> : <p className="text-muted">None</p>;
  if (!editing) {
    return (
      <>
        {stay.remark && <p>{stay.remark}</p>}
        <button type="button" onClick={() => setEditing(true)} className={`${linkStyle} cursor-pointer`}>{stay.remark ? "Edit" : "Add remark"}<span className="sr-only"> for {stay.guest}</span></button>
      </>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const remark = String(new FormData(e.currentTarget).get("remark")).trim() || undefined;
        update((d) => ({ ...d, stays: d.stays.map((s) => (s.id === stay.id ? { ...s, remark } : s)) }));
        setEditing(false);
      }}
    >
      <Field label="Remark (the owner sees this)"><textarea name="remark" defaultValue={stay.remark} rows={3} maxLength={300} autoFocus className={`${input} h-auto py-2`} /></Field>
      <div className="mt-2 flex gap-2"><button type="submit" className={primary}>Save</button><button type="button" onClick={() => setEditing(false)} className={secondary}>Cancel</button></div>
    </form>
  );
}

const STATUS: Record<Stay["status"], string> = { confirmed: "Confirmed", pending: "Pending", cancelled: "Cancelled" };

/** Adds a booking, or changes `stay` when one is given. */
function BookingForm({ stay, data, update, onClose }: { stay: Stay | null; onClose: () => void } & Pick<ViewProps, "data" | "update">) {
  const [error, setError] = useState("");
  return (
    <form
      noValidate
      className="mb-6 rounded-lg border border-rule bg-white p-5"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const get = (k: string) => String(f.get(k) ?? "").trim();
        const [guest, checkIn, checkOut] = [get("guest"), get("in"), get("out")];
        const [guests, nightly] = [Number(get("guests")), Number(get("nightly"))];
        if (!guest || !checkIn || !checkOut) return setError("Enter the guest’s name and both dates.");
        if (checkOut <= checkIn) return setError("The check-out date must be after the check-in date.");
        if (!(guests >= 1) || !(nightly > 0)) return setError("Enter the number of guests and the price per night.");
        const status = get("status") as Stay["status"];
        const edits = { guest, guests: Math.round(guests), channel: get("channel") as Channel, checkIn, checkOut, nightly, status, remark: get("remark") || undefined };
        const next: Stay = stay
          ? { ...stay, ...edits }
          : { ...edits, id: newId(), kind: "guest", bookedOn: data.today < checkIn ? data.today : checkIn, source: "leona" };
        const clash = status !== "cancelled" && clashOf(data, checkIn, checkOut, stay?.id);
        if (clash) return setError(`${clash.guest} is already booked ${dateLabel(clash.checkIn)} – ${dateLabel(clash.checkOut)}.`);
        const locked = lockedBy(data, stay, next);
        if (locked) return setError(`This would change the ${monthLabel(locked)} statement, which is locked. Reopen it on the Statements page first.`);
        const dates = `${dateLabel(checkIn)} – ${dateLabel(checkOut)}`;
        const news = !stay ? `New ${next.channel === "Direct" ? "direct" : next.channel} booking: ${guest}, ${dates}`
          : status !== stay.status ? `${guest}, ${dates}: ${status === "cancelled" ? "booking cancelled" : `now ${status}`}`
          : checkIn !== stay.checkIn || checkOut !== stay.checkOut ? `${guest}: dates changed to ${dates}`
          : nightly !== stay.nightly || next.channel !== stay.channel ? `${guest}, ${dates}: booking details changed`
          : "";
        update((d) => {
          const stays = stay ? d.stays.map((s) => (s.id === stay.id ? { ...s, ...edits } : s)) : [...d.stays, next];
          const saved = { ...d, stays: stays.sort((a, b) => a.checkIn.localeCompare(b.checkIn)) };
          return news ? logged(saved, "Bookings", news) : saved;
        });
        onClose();
      }}
    >
      <h2 className="text-base font-semibold">{stay ? `Edit ${stay.guest}’s booking` : "Add a booking"}</h2>
      <p className="mt-1 text-sm text-muted">{stay ? "To cancel it, change the status to Cancelled. It stays on the list, frees the dates and earns nothing. This doesn’t cancel it on Airbnb or Booking.com." : "For direct bookings and anything the booking system hasn’t sent."}</p>
      <div className="mt-4 grid grid-cols-4 gap-4 max-lg:grid-cols-2 max-md:grid-cols-1">
        <Field label="Guest name"><input name="guest" autoFocus defaultValue={stay?.guest} maxLength={60} className={input} /></Field>
        <Field label="Channel"><select name="channel" defaultValue={stay?.channel ?? "Direct"} className={input}>{CHANNELS.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Check-in"><input name="in" type="date" defaultValue={stay?.checkIn} className={input} /></Field>
        <Field label="Check-out"><input name="out" type="date" defaultValue={stay?.checkOut} className={input} /></Field>
        <Field label="Guests"><input name="guests" type="number" min={1} defaultValue={stay?.guests ?? 2} className={input} /></Field>
        <Field label="Price per night (LKR)"><input name="nightly" type="number" defaultValue={stay?.nightly} min={1} inputMode="numeric" className={input} /></Field>
        <Field label="Status"><select name="status" defaultValue={stay?.status} className={input}>{Object.entries(STATUS).filter(([v]) => stay || v !== "cancelled").map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        <Field label="Remark (the owner sees this)"><input name="remark" defaultValue={stay?.remark} maxLength={300} className={input} /></Field>
      </div>
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-[#a33a2a]">{error}</p>}
      <div className="mt-4 flex gap-3"><button type="submit" className={primary}>{stay ? "Save changes" : "Save booking"}</button><button type="button" onClick={onClose} className={secondary}>{stay ? "Close without saving" : "Cancel"}</button></div>
    </form>
  );
}
