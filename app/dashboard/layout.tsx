import { Montserrat } from "next/font/google";

/** The portal is all Montserrat, including the bold weight the rest of the site doesn't load. */
const montserrat = Montserrat({ subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <div className={montserrat.className}>{children}</div>;
}
