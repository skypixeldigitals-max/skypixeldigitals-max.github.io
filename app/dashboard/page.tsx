import type { Metadata } from "next";
import { OwnerPortal } from "@/components/dashboard/OwnerPortal";

export const metadata: Metadata = {
  title: "Owner Dashboard — Leona Properties",
  robots: { index: false, follow: true },
};

/** For owner logins. Anyone else is sent to /login/ or to the team view. */
export default function Dashboard() {
  return <OwnerPortal role="owner" />;
}
