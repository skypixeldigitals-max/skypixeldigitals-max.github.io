"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { OwnerData, Role } from "@/lib/owner-sample";
import { addMonths } from "@/lib/owner-stats";
import { HOME, myRole, supabase } from "@/lib/supabase";

export type Change = (data: OwnerData) => OwnerData;
type Row = { id: string; version: number; doc: OwnerData };

const colomboToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date());
/** The saved record holds an old `today`; the pages need the real one, and a year ahead to plan in. */
const fresh = (r: Row): Row => {
  const today = colomboToday();
  const ahead = addMonths(today.slice(0, 7), 12);
  return { ...r, doc: { ...r.doc, today, lastMonth: ahead > r.doc.lastMonth ? ahead : r.doc.lastMonth } };
};

async function fetchRows(): Promise<Row[]> {
  const { data, error } = await supabase.from("villas").select("id, version, doc").order("id");
  if (error) throw error;
  return (data as Row[]).map(fresh);
}

/**
 * The villas this login may see. A change shows at once, then goes to the
 * database, which checks it and returns the saved record. New data is picked
 * up every 20 seconds while the page is in view.
 */
export function usePortal(role: Role) {
  const [all, setAll] = useState<OwnerData[] | null>(null);
  const [problem, setProblem] = useState("");
  const rows = useRef<Row[]>([]);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(0);

  const show = useCallback((next: Row[]) => {
    rows.current = next;
    setAll(next.map((r) => r.doc));
  }, []);

  useEffect(() => {
    let live = true;
    const load = async () => {
      if (pending.current) return;
      const next = await fetchRows();
      if (live && !pending.current) show(next);
    };
    const refresh = () => { if (!document.hidden) load().catch(() => {}); };
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return location.replace("/login/");
      const mine = await myRole();
      if (!live) return;
      if (!mine) return location.replace("/login/#no-access");
      if (mine !== role) return location.replace(HOME[mine]);
      await load();
    })().catch(() => live && setProblem("We couldn’t load the dashboard. Check your connection and reload the page."));
    const timer = setInterval(() => { if (rows.current.length) refresh(); }, 20_000);
    document.addEventListener("visibilitychange", refresh);
    const { data: sub } = supabase.auth.onAuthStateChange((event) => { if (event === "SIGNED_OUT") location.replace("/login/"); });
    return () => {
      live = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      sub.subscription.unsubscribe();
    };
  }, [role, show]);

  const update = useCallback((id: string, change: Change) => {
    setProblem("");
    setAll((now) => now && now.map((d) => (d.id === id ? change(d) : d)));
    pending.current++;
    // One save at a time, each applied to the latest saved record.
    queue.current = queue.current.then(async () => {
      try {
        for (let attempt = 0; ; attempt++) {
          const row = rows.current.find((r) => r.id === id)!;
          const { data, error } = await supabase.rpc("save_villa", { villa: id, based_on: row.version, new_doc: change(row.doc) });
          if (!error) {
            const saved = fresh({ id, ...(data as Omit<Row, "id">[])[0] });
            rows.current = rows.current.map((r) => (r.id === id ? saved : r));
            break;
          }
          // Someone else saved first: take their version and apply this change on top.
          if (error.message !== "stale" || attempt === 3) throw error;
          rows.current = await fetchRows();
        }
      } catch (e) {
        const { code, message } = e as { code?: string; message?: string };
        setProblem(code === "22023" && message ? message : "Your last change wasn’t saved. Check your connection and try again.");
      }
      if (--pending.current === 0) show(rows.current);
    });
  }, [show]);

  /** Team only. Settles once the villa is saved and on screen, or fails with the reason. */
  const addVilla = useCallback((doc: OwnerData) => {
    const job = queue.current.then(async () => {
      const { error } = await supabase.rpc("add_villa", { new_doc: doc });
      if (error) throw error;
      show(await fetchRows());
    });
    queue.current = job.catch(() => {});
    return job;
  }, [show]);

  return { all, update, addVilla, problem };
}
