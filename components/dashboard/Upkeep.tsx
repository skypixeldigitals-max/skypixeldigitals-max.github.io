"use client";

import { useState } from "react";
import type { Approval, Check, Job } from "@/lib/owner-sample";
import { dateFull, dateLabel, inDays, lastCheck, lkr, logged, monthLabel, newId, nextCheck, waiting } from "@/lib/owner-stats";
import { PageHead, type ViewProps } from "./OwnerPortal";
import { Card, Field, input, linkStyle, primary, secondary, Tag } from "./ui";

export const JOB_STATE: Record<Job["state"], string> = { done: "Done", active: "In progress", planned: "Planned" };
const RESULT = { good: "Good", watch: "Keep an eye on", fix: "Needs fixing" } as const;
const ANSWER: Record<Approval["state"], string> = { waiting: "Waiting for answer", approved: "Approved", declined: "Declined" };

const FORMS = { check: "Schedule a check", job: "Add a task", approval: "Ask for approval" } as const;
type FormName = keyof typeof FORMS;

export function Upkeep({ data, role, update, ask }: ViewProps) {
  const [form, setForm] = useState<FormName | null>(null);
  const [recording, setRecording] = useState(false);
  const team = role === "team";
  const next = nextCheck(data);
  const last = lastCheck(data);
  const later = data.checks.filter((c) => c.state === "booked" && c.id !== next?.id).sort((a, b) => a.date.localeCompare(b.date));
  const open = waiting(data);
  const answered = data.approvals.filter((a) => a.state !== "waiting");
  const jobs = (state: Job["state"]) =>
    data.jobs.filter((j) => j.state === state).sort((a, b) => (state === "done" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));

  return (
    <div>
      <PageHead title="Upkeep">
        {team && (Object.keys(FORMS) as FormName[]).map((f) => (
          <button key={f} type="button" aria-expanded={form === f} onClick={() => setForm(form === f ? null : f)} className={form === f ? primary : secondary}>{FORMS[f]}</button>
        ))}
      </PageHead>

      {form && <AddForm key={form} kind={form} today={data.today} onClose={() => setForm(null)} update={update} />}

      {(open.length > 0 || team) && (
        <Card title={team ? "Waiting for the owner" : "Needs your approval"} className="mb-6">
          <ul className="divide-y divide-rule px-5">
            {open.map((a) => <Waiting key={a.id} approval={a} team={team} update={update} ask={ask} />)}
            {!open.length && <li className="py-5 text-sm text-muted">Nothing is waiting for an answer.</li>}
          </ul>
        </Card>
      )}

      <div className="grid grid-cols-2 items-start gap-6 max-lg:grid-cols-1">
        <Card title="Next check" action={team && next ? <button type="button" aria-expanded={recording} onClick={() => setRecording((r) => !r)} className={`${linkStyle} cursor-pointer`}>Record result</button> : undefined}>
          {next ? (
            <div className="p-5">
              <p className="text-2xl font-bold tracking-[-0.02em]">{dateFull(next.date)}</p>
              <p className="mt-1 text-sm text-muted">{inDays(data.today, next.date)} · {next.title}</p>
              <p className="mt-4 text-sm">{next.covers}</p>
              {later.length > 0 && (
                <ul className="mt-5 divide-y divide-rule border-t border-rule text-sm">
                  {later.map((c) => <li key={c.id} className="flex justify-between gap-4 pt-3 pb-3"><span>{c.title}</span><span className="whitespace-nowrap text-muted">{dateFull(c.date)}</span></li>)}
                </ul>
              )}
            </div>
          ) : <p className="p-5 text-sm text-muted">No check is booked yet.</p>}
          {recording && next && <ResultForm check={next} today={data.today} onClose={() => setRecording(false)} update={update} />}
        </Card>

        <Card title="Last check">
          {last ? (
            <div className="p-5">
              <p className="text-sm text-muted">{dateFull(last.date)} · {last.title}</p>
              <p className="mt-3 text-sm">{last.summary}</p>
              <ul className="mt-4 divide-y divide-rule border-t border-rule text-sm">
                {last.findings?.map((f) => (
                  <li key={f.item} className="flex items-start justify-between gap-4 py-3">
                    <span><span className="font-semibold">{f.item}</span>{f.note && <span className="block text-muted">{f.note}</span>}</span>
                    <Tag>{RESULT[f.result]}</Tag>
                  </li>
                ))}
              </ul>
            </div>
          ) : <p className="p-5 text-sm text-muted">The first check hasn’t happened yet.</p>}
        </Card>
      </div>

      {(["active", "planned", "done"] as const).map((state) => (
        <Card key={state} title={state === "done" ? "Completed work" : state === "active" ? "In progress" : "Planned"} className="mt-6">
          <ul className="divide-y divide-rule px-5">
            {jobs(state).map((j) => <Task key={j.id + j.state} job={j} data={data} team={team} update={update} />)}
            {!jobs(state).length && <li className="py-5 text-sm text-muted">Nothing here right now.</li>}
          </ul>
        </Card>
      ))}
      <p className="mt-4 text-sm text-muted">Costs come off the payout for the month the work was done.</p>

      {answered.length > 0 && (
        <Card title="Past approvals" className="mt-6">
          <ul className="divide-y divide-rule px-5">
            {answered.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-4 py-4 text-sm">
                <div>
                  <p className="font-semibold">{a.title} · {lkr(a.cost)}</p>
                  <p className="mt-1 text-muted">Answered {dateFull(a.answeredOn!)}{a.answerNote && ` · “${a.answerNote}”`}</p>
                </div>
                <Tag>{ANSWER[a.state]}</Tag>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function Waiting({ approval: a, team, update, ask }: { approval: Approval; team: boolean } & Pick<ViewProps, "update" | "ask">) {
  const [note, setNote] = useState("");
  const answer = (state: "approved" | "declined") =>
    update((d) => {
      const next = {
        ...d,
        approvals: d.approvals.map((x) => (x.id === a.id ? { ...x, state, answeredOn: d.today, answerNote: note.trim() || undefined } : x)),
        // An approved job goes straight on the plan. Its cost is only charged once the work is done.
        jobs: state === "approved" ? [...d.jobs, { id: `job-${a.id}`, title: a.title, note: `Approved up to ${lkr(a.cost)}`, date: a.answerBy, cost: 0, state: "planned" as const }] : d.jobs,
      };
      return logged(next, "Upkeep", `${a.title}: ${state === "approved" ? "approved" : "declined"} by the owner`);
    });
  return (
    <li className="py-5">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1">
        <p className="font-semibold">{a.title}</p>
        <p className="font-semibold whitespace-nowrap tabular-nums">{lkr(a.cost)}</p>
      </div>
      <p className="mt-1 text-sm">{a.reason}</p>
      <p className="mt-1 text-sm text-muted">Asked {dateLabel(a.askedOn)} · answer by {dateLabel(a.answerBy)}</p>
      {!team && (
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <Field label="Note (optional)" className="w-72 max-md:w-full"><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} className={input} /></Field>
          <button type="button" onClick={() => answer("approved")} className={primary}>Approve {lkr(a.cost)}</button>
          <button type="button" onClick={() => answer("declined")} className={secondary}>Decline</button>
          <button type="button" onClick={() => ask("maintenance", `About “${a.title}”: `)} className={`${linkStyle} cursor-pointer px-2`}>Ask a question</button>
        </div>
      )}
    </li>
  );
}

function Task({ job: j, data, team, update }: { job: Job; team: boolean } & Pick<ViewProps, "data" | "update">) {
  const [closing, setClosing] = useState(false);
  const [error, setError] = useState("");
  const set = (change: Partial<Job>, text: string) =>
    update((d) => logged({ ...d, jobs: d.jobs.map((x) => (x.id === j.id ? { ...x, ...change } : x)) }, "Upkeep", text));
  return (
    <li className="py-4 text-sm">
      <div className="grid grid-cols-[minmax(0,1fr)_7rem_8rem] items-center gap-4 max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-y-1">
        <div><p className="font-semibold">{j.title}</p><p className="mt-1 text-muted">{j.note}</p></div>
        <p className="text-muted max-md:row-start-2">{dateFull(j.date)}</p>
        <p className="text-right font-semibold tabular-nums max-md:col-start-2 max-md:row-start-1">{j.cost ? lkr(j.cost) : <span className="font-normal text-muted">No cost yet</span>}</p>
      </div>
      {team && j.state !== "done" && !closing && (
        <div className="mt-3 flex flex-wrap gap-3">
          {j.state === "planned" && <button type="button" onClick={() => set({ state: "active" }, `${j.title}: work started`)} className={secondary}>Start</button>}
          <button type="button" onClick={() => setClosing(true)} className={secondary}>Mark done</button>
        </div>
      )}
      {team && j.state === "done" && !closing && !data.statements?.[j.date.slice(0, 7)] && (
        <button type="button" onClick={() => setClosing(true)} className={`${linkStyle} cursor-pointer`}>Change cost or date<span className="sr-only"> of {j.title}</span></button>
      )}
      {closing && (
        <form
          noValidate
          className="mt-3 flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const [raw, date] = [String(f.get("cost")).trim(), String(f.get("date"))];
            const cost = Number(raw);
            if (!raw || !Number.isFinite(cost) || cost < 0) return setError("Enter the final cost, or 0 if it was free.");
            if (!date || date > data.today) return setError("Choose the day it was finished, up to today.");
            if (data.statements?.[date.slice(0, 7)]) return setError(`The ${monthLabel(date.slice(0, 7))} statement is locked. Choose a later date, or reopen it first.`);
            update((d) => logged({ ...d, jobs: d.jobs.map((x) => (x.id === j.id ? { ...x, state: "done", cost, date } : x)) }, "Upkeep", j.state === "done" ? `${j.title}: cost or date corrected` : `${j.title}: finished`));
            setClosing(false);
          }}
        >
          <Field label="Final cost (LKR)" className="w-44"><input name="cost" type="number" min={0} inputMode="numeric" defaultValue={j.state === "done" ? j.cost : undefined} className={input} /></Field>
          <Field label="Finished on" className="w-44"><input name="date" type="date" max={data.today} defaultValue={j.state === "done" ? j.date : data.today} className={input} /></Field>
          <button type="submit" className={primary}>{j.state === "done" ? "Save" : "Save as done"}</button>
          <button type="button" onClick={() => setClosing(false)} className={secondary}>Cancel</button>
          {error && <p role="alert" className="w-full font-semibold text-[#a33a2a]">{error}</p>}
        </form>
      )}
    </li>
  );
}

function AddForm({ kind, today, onClose, update }: { kind: FormName; today: string; onClose: () => void } & Pick<ViewProps, "update">) {
  const [error, setError] = useState("");
  return (
    <form
      noValidate
      className="mb-6 rounded-lg border border-rule bg-white p-5"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const get = (k: string) => String(f.get(k) ?? "").trim();
        const [title, note, date, cost] = [get("title"), get("note"), get("date"), Number(get("cost"))];
        if (!title || !note || !date) return setError("Fill in every box.");
        if (date < today) return setError("Choose today or a later date.");
        if (kind === "approval" && !(cost > 0)) return setError("Enter the cost the owner is approving.");
        const id = newId();
        update((d) =>
          kind === "check" ? logged({ ...d, checks: [...d.checks, { id, title, covers: note, date, state: "booked" }] }, "Upkeep", `${title} booked for ${dateLabel(date)}`)
          : kind === "job" ? logged({ ...d, jobs: [...d.jobs, { id, title, note, date, cost: 0, state: "planned" }] }, "Upkeep", `${title}: planned for ${dateLabel(date)}`)
          : logged({ ...d, approvals: [{ id, title, reason: note, cost, askedOn: d.today, answerBy: date, state: "waiting" }, ...d.approvals] }, "Upkeep", `${title}: waiting for approval`));
        onClose();
      }}
    >
      <h2 className="text-base font-semibold">{FORMS[kind]}</h2>
      <p className="mt-1 text-sm text-muted">The owner sees this as soon as you save it.</p>
      <div className="mt-4 grid grid-cols-2 gap-4 max-md:grid-cols-1">
        <Field label={kind === "check" ? "Name of the check" : "What is it?"}><input name="title" maxLength={80} className={input} /></Field>
        <Field label={{ check: "What it covers, separated by commas", job: "Details", approval: "Why it’s needed" }[kind]}><input name="note" maxLength={200} className={input} /></Field>
        <Field label={kind === "approval" ? "Answer needed by" : "Date"}><input name="date" type="date" min={today} className={input} /></Field>
        {kind === "approval" && <Field label="Cost (LKR)"><input name="cost" type="number" min={1} inputMode="numeric" className={input} /></Field>}
      </div>
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-[#a33a2a]">{error}</p>}
      <div className="mt-4 flex gap-3"><button type="submit" className={primary}>Save</button><button type="button" onClick={onClose} className={secondary}>Cancel</button></div>
    </form>
  );
}

function ResultForm({ check, today, onClose, update }: { check: Check; today: string; onClose: () => void } & Pick<ViewProps, "update">) {
  const [error, setError] = useState("");
  const items = check.covers.split(/,| and /).map((s) => s.trim()).filter(Boolean).map((s) => s[0].toUpperCase() + s.slice(1));
  return (
    <form
      noValidate
      className="border-t border-rule p-5"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const summary = String(f.get("summary")).trim();
        if (!summary) return setError("Write a short summary for the owner.");
        const findings = items.map((item, i) => ({ item, result: f.get(`r${i}`) as "good" | "watch" | "fix", note: String(f.get(`n${i}`)).trim() || undefined }));
        update((d) => logged({ ...d, checks: d.checks.map((c) => (c.id === check.id ? { ...c, state: "done", date: today, summary, findings } : c)) }, "Upkeep", `${check.title} completed`));
        onClose();
      }}
    >
      {items.map((item, i) => (
        <fieldset key={item} className="mb-4 grid grid-cols-[9rem_minmax(0,1fr)] gap-x-3">
          <legend className="text-sm font-semibold">{item}</legend>
          <select name={`r${i}`} aria-label={`${item} result`} className={input}>
            {Object.entries(RESULT).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <input name={`n${i}`} aria-label={`${item} note`} placeholder="Note (optional)" maxLength={120} className={input} />
        </fieldset>
      ))}
      <Field label="Summary for the owner"><textarea name="summary" rows={3} maxLength={400} className={`${input} h-auto py-2`} /></Field>
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-[#a33a2a]">{error}</p>}
      <div className="mt-4 flex gap-3"><button type="submit" className={primary}>Save result</button><button type="button" onClick={onClose} className={secondary}>Cancel</button></div>
    </form>
  );
}
