import Link from "next/link";

import {
  getAdminStatusCounts,
  getDashboardCatalogueCounts,
  getUserStatusCounts,
} from "@/lib/store";
import type { StatusCounts } from "@/lib/types";

function StatCards({
  cards,
}: {
  cards: { label: string; value: number; href: string }[];
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Link
          key={card.label}
          href={card.href}
          className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 hover:border-amber-400/40"
        >
          <div className="text-sm text-zinc-400">{card.label}</div>
          <div className="mt-2 text-3xl font-semibold text-white">{card.value}</div>
        </Link>
      ))}
    </div>
  );
}

function statusCards(label: string, href: string, stats: StatusCounts) {
  return [
    { label: `${label} total`, value: stats.total, href },
    { label: "Active", value: stats.active, href },
    { label: "Deactive", value: stats.deactive, href },
    { label: "Blocked", value: stats.blocked, href },
  ];
}

export default async function DashboardPage() {
  const [catalogue, userStats, adminStats] = await Promise.all([
    getDashboardCatalogueCounts(),
    getUserStatusCounts(),
    getAdminStatusCounts(),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Catalogue, app-user, and admin-user statistics from Postgres.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-zinc-500">Catalogue</h2>
        <StatCards
          cards={[
            { label: "Prompts", value: catalogue.prompts, href: "/prompts" },
            { label: "Premium", value: catalogue.premium, href: "/prompts" },
            { label: "Featured", value: catalogue.featured, href: "/prompts" },
            { label: "Open reports", value: catalogue.openReports, href: "/reports" },
          ]}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-zinc-500">App users</h2>
        <StatCards cards={statusCards("App users", "/users", userStats)} />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-zinc-500">Admin users</h2>
        <StatCards cards={statusCards("Admins", "/admins", adminStats)} />
      </section>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/prompts/new"
          className="inline-flex rounded-lg bg-amber-400 px-4 py-2 font-semibold text-zinc-950"
        >
          Create prompt
        </Link>
        <Link
          href="/categories/new"
          className="inline-flex rounded-lg border border-zinc-700 px-4 py-2 font-semibold text-zinc-200 hover:bg-zinc-800"
        >
          Create category
        </Link>
        <Link
          href="/users/new"
          className="inline-flex rounded-lg border border-zinc-700 px-4 py-2 font-semibold text-zinc-200 hover:bg-zinc-800"
        >
          Create app user
        </Link>
        <Link
          href="/admins/new"
          className="inline-flex rounded-lg border border-zinc-700 px-4 py-2 font-semibold text-zinc-200 hover:bg-zinc-800"
        >
          Create admin
        </Link>
      </div>
    </div>
  );
}
