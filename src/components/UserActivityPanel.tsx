import Link from "next/link";

import type { UserActivity } from "@/lib/types";

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="text-sm text-zinc-400">{label}</div>
      <div className="mt-2 text-3xl font-semibold text-white">{value}</div>
    </div>
  );
}

function PromptList({
  title,
  empty,
  items,
}: {
  title: string;
  empty: string;
  items: { id: string; title: string; type: string; createdAt: string }[];
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-medium text-white">{title}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-zinc-500">{empty}</p>
      ) : (
        <ul className="divide-y divide-zinc-800 overflow-hidden rounded-2xl border border-zinc-800">
          {items.map((item) => (
            <li key={`${title}-${item.id}-${item.createdAt}`} className="flex items-center justify-between gap-3 bg-zinc-950 px-4 py-3">
              <div>
                <Link href={`/prompts/${item.id}`} className="font-medium text-amber-300 hover:underline">
                  {item.title}
                </Link>
                <div className="text-xs capitalize text-zinc-500">
                  {item.type} · {new Date(item.createdAt).toLocaleString()}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function UserActivityPanel({ activity }: { activity: UserActivity }) {
  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Favorites" value={activity.favoriteCount} />
        <StatCard label="Unlocked" value={activity.unlockCount} />
        <StatCard label="Reports" value={activity.reportCount} />
      </div>

      <PromptList title="Favorite prompts" empty="No favorites yet." items={activity.favorites} />
      <PromptList title="Unlocked prompts" empty="No ad unlocks yet." items={activity.unlocks} />

      <section className="space-y-3">
        <h2 className="text-lg font-medium text-white">Reports submitted</h2>
        {activity.reports.length === 0 ? (
          <p className="text-sm text-zinc-500">No reports from this user.</p>
        ) : (
          <ul className="divide-y divide-zinc-800 overflow-hidden rounded-2xl border border-zinc-800">
            {activity.reports.map((report) => (
              <li key={report.id} className="bg-zinc-950 px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    href={`/prompts/${report.promptId}`}
                    className="font-medium text-amber-300 hover:underline"
                  >
                    {report.promptTitle}
                  </Link>
                  <span className="text-xs capitalize text-zinc-400">{report.status}</span>
                </div>
                <div className="mt-1 text-sm text-zinc-300">{report.reason}</div>
                <div className="mt-1 text-xs text-zinc-500">
                  {new Date(report.createdAt).toLocaleString()}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
