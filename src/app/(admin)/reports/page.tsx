import { ReportsTable } from "@/components/ReportsTable";
import { listReports } from "@/lib/store";

export default async function ReportsPage() {
  const reports = await listReports();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Reports</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Mock inbox for user-submitted prompt reports from the mobile app.
        </p>
      </div>
      <ReportsTable reports={reports} />
    </div>
  );
}
