import type { Metadata } from "next";
import { OwnerPortal } from "@/components/dashboard/OwnerPortal";

export const metadata: Metadata = {
  title: "Team Dashboard — Leona Properties",
  robots: { index: false, follow: false },
};

/** The Leona side of the owner portal. Sample data only: it has no login yet. */
export default function TeamDashboard() {
  return <OwnerPortal role="team" />;
}
