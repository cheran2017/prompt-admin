import Link from "next/link";

import { ListSearchToolbar, PaginationControls } from "@/components/ListControls";
import { UsersTable } from "@/components/UsersTable";
import { getUserStatusCounts, listUsersWithActivityCounts } from "@/lib/store";
import type { UserStatus } from "@/lib/types";

type Props = {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
};

export default async function UsersPage({ searchParams }: Props) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const status = (
    params.status === "active" || params.status === "deactive" || params.status === "blocked"
      ? params.status
      : "all"
  ) as UserStatus | "all";
  const page = Math.max(1, Number(params.page) || 1);

  const [result, stats] = await Promise.all([
    listUsersWithActivityCounts({ query: q || undefined, status, page, pageSize: 20 }),
    getUserStatusCounts(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">App users</h1>
          <p className="mt-1 text-sm text-zinc-400">
            {stats.total} accounts · {stats.active} active · {stats.deactive} deactive · {stats.blocked}{" "}
            blocked
          </p>
        </div>
        <Link href="/users/new" className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-zinc-950">
          New user
        </Link>
      </div>

      <ListSearchToolbar
        basePath="/users"
        q={q}
        filterKey="status"
        filterValue={status}
        filterOptions={[
          { value: "all", label: "All statuses" },
          { value: "active", label: "Active" },
          { value: "deactive", label: "Deactive" },
          { value: "blocked", label: "Blocked" },
        ]}
        placeholder="Search name, email, id…"
      />

      <UsersTable users={result.items} />

      <PaginationControls
        basePath="/users"
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        query={{ q: q || undefined, status }}
      />
    </div>
  );
}
