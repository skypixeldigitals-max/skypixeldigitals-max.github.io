"use client";

import { useCallback, useEffect, useState } from "react";
import type { Channel, OwnerData } from "@/lib/owner-sample";
import { addMonths, CHANNELS, logged, monthLabel, newId, openMonths } from "@/lib/owner-stats";
import { supabase } from "@/lib/supabase";
import { PageHead, type ViewProps } from "./OwnerPortal";
import { Card, Field, input, linkStyle, primary, secondary, Tag } from "./ui";

type Values = Pick<OwnerData, "villa" | "owner" | "firstMonth" | "managementFee" | "channelFee">;

/** An empty record, ready for its first booking. */
export const newVilla = (values: Values, today: string): OwnerData => {
  const none = { management: 0, finance: 0, maintenance: 0 };
  return logged({
    ...values, id: `villa-${newId()}`, today, lastMonth: addMonths(today.slice(0, 7), 12),
    stays: [], jobs: [], checks: [], approvals: [], messages: [], updates: [], seen: { owner: none, team: none },
  }, "General", "Your dashboard is ready");
};

const FEES = ["management", ...CHANNELS] as const;

export function VillaForm({ data, today, onSave, onClose }: { data?: OwnerData; today: string; onSave: (v: Values) => void | Promise<void>; onClose?: () => void }) {
  const [error, setError] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "saved">("idle");
  const now = today.slice(0, 7);
  const months = Array.from({ length: 25 }, (_, i) => addMonths(now, -i));
  if (data && !months.includes(data.firstMonth)) months.push(data.firstMonth);
  const share = (n?: number) => (n === undefined ? undefined : Math.round(n * 1000) / 10);
  const open = data ? openMonths(data) : [];

  return (
    <form
      noValidate
      onChange={() => setState("idle")}
      className={data ? "p-5" : "mb-6 rounded-lg border border-rule bg-white p-5"}
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const get = (k: string) => String(f.get(k) ?? "").trim();
        if (!get("villa") || !get("owner")) return setError("Enter the villa’s name and the owner’s name.");
        const fees = FEES.map((k) => (get(k) ? Number(get(k)) : NaN));
        if (!fees.every((n) => n >= 0 && n <= 100)) return setError("Enter every fee as a percentage from 0 to 100. Use 0 if there is none.");
        const [management, ...channels] = fees.map((n) => Math.round(n * 10) / 1000);
        setError("");
        setState("busy");
        try {
          await onSave({
            villa: get("villa"), owner: get("owner"), firstMonth: get("firstMonth"), managementFee: management,
            channelFee: Object.fromEntries(CHANNELS.map((c, i) => [c, channels[i]])) as Record<Channel, number>,
          });
          setState("saved");
        } catch {
          setState("idle");
          setError("The villa wasn’t saved. Check your connection and try again.");
        }
      }}
    >
      {!data && <h2 className="mb-4 text-base font-semibold">Add a villa</h2>}
      <div className="grid grid-cols-4 gap-4 max-lg:grid-cols-2 max-md:grid-cols-1">
        <Field label="Villa name"><input name="villa" autoFocus={!data} defaultValue={data?.villa} maxLength={60} className={input} /></Field>
        <Field label="Owner’s name"><input name="owner" defaultValue={data?.owner} maxLength={60} className={input} /></Field>
        <Field label="First month to show" className="lg:col-span-2">
          <select name="firstMonth" defaultValue={data?.firstMonth ?? now} className={input}>{months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}</select>
        </Field>
        {FEES.map((k) => (
          <Field key={k} label={k === "management" ? "Leona’s fee (%)" : `${k} fee (%)`}>
            <input name={k} type="number" min={0} max={100} step={0.1} inputMode="decimal" defaultValue={share(k === "management" ? data?.managementFee : data?.channelFee[k])} className={input} />
          </Field>
        ))}
      </div>
      {data && (
        <p className="mt-4 text-sm text-muted">
          New fees apply to every month that isn’t locked{open.length ? `, including ${open.map(monthLabel).join(", ")}. Lock finished months first if their fees shouldn’t change` : ""}.
        </p>
      )}
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-[#a33a2a]">{error}</p>}
      <div className="mt-4 flex items-center gap-3">
        <button type="submit" disabled={state === "busy"} className={primary}>{data ? "Save details" : "Add villa"}</button>
        {data && state === "saved" && <p role="status" className="text-sm font-semibold text-[#1d5a43]">Details updated</p>}
        {onClose && <button type="button" onClick={onClose} className={secondary}>Cancel</button>}
      </div>
    </form>
  );
}

export function VillaDetails({ data, update }: ViewProps) {
  return (
    <div>
      <PageHead title="Villa details" />
      <Card title="Names and fees">
        <VillaForm
          data={data}
          today={data.today}
          onSave={(v) => update((d) => {
            const fees = v.managementFee !== d.managementFee || CHANNELS.some((c) => v.channelFee[c] !== d.channelFee[c]);
            return fees ? logged({ ...d, ...v }, "Money", "Fees updated") : { ...d, ...v };
          })}
        />
      </Card>
      <Logins villa={data.id} />
    </div>
  );
}

type Login = { email: string; ready: boolean };
const USERS = `https://supabase.com/dashboard/project/ukqgafyqxbcvynwdghqq/auth/users`;

/** Which emails open this villa on the owner side. The password itself is set up in Supabase. */
function Logins({ villa }: { villa: string }) {
  const [list, setList] = useState<Login[] | null>(null);
  const [removing, setRemoving] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("villa_logins", { villa });
    if (error) setError("We couldn’t load the logins. Reload the page to try again.");
    else setList(data as Login[]);
  }, [villa]);
  useEffect(() => { load(); }, [load]);

  const save = async (who: string, allowed: boolean) => {
    setBusy(true);
    setError("");
    const { error } = await supabase.rpc("set_owner", { villa, who, allowed });
    if (error) setError(error.code === "22023" ? error.message : "That wasn’t saved. Check your connection and try again.");
    else await load();
    setBusy(false);
    setRemoving("");
    return !error;
  };

  return (
    <Card title="Owner logins" className="mt-6">
      <ul className="divide-y divide-rule px-5 text-sm">
        {list?.map((l) => (
          <li key={l.email} className="py-4">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
              <p className="font-semibold break-all">{l.email}</p>
              <div className="flex items-center gap-4">
                <Tag>{l.ready ? "Can log in" : "No login yet"}</Tag>
                {removing === l.email ? (
                  <>
                    <button type="button" disabled={busy} onClick={() => save(l.email, false)} className={secondary}>Yes, remove access</button>
                    <button type="button" onClick={() => setRemoving("")} className={`${linkStyle} cursor-pointer`}>Keep</button>
                  </>
                ) : (
                  <button type="button" onClick={() => setRemoving(l.email)} className={`${linkStyle} cursor-pointer`}>Remove<span className="sr-only"> {l.email}</span></button>
                )}
              </div>
            </div>
            {!l.ready && (
              <p className="mt-2 text-muted">
                Create it in <a href={USERS} target="_blank" rel="noopener" className="font-semibold text-forest underline underline-offset-4">Supabase</a>: Add user, Create new user, this exact email, a password, and tick Auto Confirm User. It connects to this villa by itself.
              </p>
            )}
          </li>
        ))}
        {list && !list.length && <li className="py-5 text-muted">No owner can open this villa yet. Add their email below.</li>}
        {!list && !error && <li role="status" className="py-5 text-muted">Loading…</li>}
      </ul>
      <form
        noValidate
        className="flex flex-wrap items-end gap-3 border-t border-rule p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          if (await save(String(new FormData(form).get("email")), true)) form.reset();
        }}
      >
        <Field label="Owner’s email" className="w-80 max-md:w-full"><input name="email" type="email" autoComplete="off" maxLength={254} className={input} /></Field>
        <button type="submit" disabled={busy} className={primary}>Give access</button>
        {error && <p role="alert" className="w-full text-sm font-semibold text-[#a33a2a]">{error}</p>}
      </form>
    </Card>
  );
}
