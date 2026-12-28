import type { Job, OwnerData } from "@/lib/owner-sample";
import { dateFull, lkr } from "@/lib/owner-stats";
import { PageHead } from "./OwnerPortal";
import { Card, Tag } from "./ui";

export const JOB_STATE: Record<Job["state"], string> = { done: "Done", active: "In progress", planned: "Planned" };

export function Maintenance({ data }: { data: OwnerData }) {
  const open = data.jobs.filter((j) => j.state !== "done").sort((a, b) => a.date.localeCompare(b.date));
  const done = data.jobs.filter((j) => j.state === "done");
  return (
    <div>
      <PageHead title="Maintenance" />
      <Card title="Open"><Jobs jobs={open} /></Card>
      <Card title="Completed" className="mt-6"><Jobs jobs={done} /></Card>
      <p className="mt-4 text-sm text-muted">Costs come off the payout for the month the work was done.</p>
    </div>
  );
}

function Jobs({ jobs }: { jobs: Job[] }) {
  return (
    <ul className="divide-y divide-rule px-5">
      {jobs.map((j) => (
        <li key={j.id} className="grid grid-cols-[minmax(0,1fr)_7rem_7rem_7rem] items-center gap-4 py-4 text-sm max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-y-1">
          <div><p className="font-semibold">{j.title}</p><p className="mt-1 text-muted">{j.note}</p></div>
          <p className="text-muted max-md:row-start-2">{dateFull(j.date)}</p>
          <p className="max-md:col-start-2 max-md:row-start-1 max-md:text-right"><Tag>{JOB_STATE[j.state]}</Tag></p>
          <p className="text-right font-semibold tabular-nums max-md:row-start-2">{j.cost ? lkr(j.cost) : "No cost yet"}</p>
        </li>
      ))}
    </ul>
  );
}
