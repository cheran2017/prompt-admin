import Link from "next/link";

import { AdminsTable } from "@/components/AdminsTable";
import { countByStatus, listAdmins } from "@/lib/store";

export default async function AdminsPage() {
  const admins = await listAdmins();
  const stats = countByStatus(admins);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Admin users</h1>
          <p className="mt-1 text-sm text-zinc-400">
            {stats.total} accounts · {stats.active} active · {stats.deactive} deactive · {stats.blocked} blocked
          </p>
        </div>
        <Link href="/admins/new" className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-zinc-950">
          New admin
        </Link>
      </div>
      <AdminsTable admins={admins} />
    </div>
  );
}
