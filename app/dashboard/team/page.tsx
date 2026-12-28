import type { Metadata } from "next";
import { OwnerPortal } from "@/components/dashboard/OwnerPortal";

export const metadata: Metadata = {
  title: "Team Dashboard — Leona Properties",
  robots: { index: false, follow: false },
};

/** For Leona admin logins. Anyone else is sent to /login/ or to the owner view. */
export default function TeamDashboard() {
  return <OwnerPortal role="team" />;
}
