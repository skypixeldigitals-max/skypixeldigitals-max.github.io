"use client";

import { useCallback, useEffect, useState } from "react";
import { samplePortal, type OwnerData } from "@/lib/owner-sample";

/**
 * Stand-in for the real database. Both sides of the portal read and write one
 * copy in this browser, so a change made in the team view shows in the owner
 * view, even in another tab. Nothing leaves the device. When there is a real
 * backend, this file is the part that gets replaced.
 */
const KEY = "leona-portal-sample-v1";

const read = (): OwnerData[] => {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? (JSON.parse(saved) as OwnerData[]) : samplePortal;
  } catch {
    return samplePortal;
  }
};

export type Change = (data: OwnerData) => OwnerData;

export function usePortal() {
  const [all, setAll] = useState(samplePortal);

  useEffect(() => {
    const load = () => setAll(read());
    load();
    const other = (e: StorageEvent) => { if (e.key === KEY || e.key === null) load(); };
    window.addEventListener("storage", other);
    return () => window.removeEventListener("storage", other);
  }, []);

  // Starts from what is stored, not what is on screen, so two open tabs don't undo each other.
  const update = useCallback((id: string, change: Change) => {
    const next = read().map((p) => (p.id === id ? change(p) : p));
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: keep it on screen only */ }
    setAll(next);
  }, []);

  const reset = useCallback(() => {
    try { localStorage.removeItem(KEY); } catch { /* nothing stored */ }
    setAll(samplePortal);
  }, []);

  return { all, update, reset };
}
