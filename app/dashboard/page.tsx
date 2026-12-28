import type { Metadata } from "next";
import { OwnerPortal } from "@/components/dashboard/OwnerPortal";

export const metadata: Metadata = {
  title: "Owner Dashboard — Leona Properties",
  robots: { index: false, follow: true },
};

/** Runs on sample data until there are owner logins and a live source. */
export default function Dashboard() {
  return <OwnerPortal role="owner" />;
}
