"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";

type Props = {
  basePath: string;
  page: number;
  pageSize: number;
  total: number;
  query?: Record<string, string | undefined>;
};

function hrefFor(basePath: string, page: number, query: Record<string, string | undefined> = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value && value !== "all") params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function PaginationControls({ basePath, page, pageSize, total, query = {} }: Props) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const prevPage = Math.max(1, page - 1);
  const nextPage = Math.min(totalPages, page + 1);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-zinc-400">
      <p>
        Page {page} of {totalPages} · {total} total
      </p>
      <div className="flex gap-2">
        <Link
          href={hrefFor(basePath, prevPage, query)}
          aria-disabled={page <= 1}
          className={`rounded-md border border-zinc-700 px-3 py-1.5 ${
            page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-zinc-800"
          }`}
        >
          Previous
        </Link>
        <Link
          href={hrefFor(basePath, nextPage, query)}
          aria-disabled={page >= totalPages}
          className={`rounded-md border border-zinc-700 px-3 py-1.5 ${
            page >= totalPages ? "pointer-events-none opacity-40" : "hover:bg-zinc-800"
          }`}
        >
          Next
        </Link>
      </div>
    </div>
  );
}

type SearchToolbarProps = {
  basePath: string;
  q: string;
  filterKey: string;
  filterValue: string;
  filterOptions: { value: string; label: string }[];
  placeholder: string;
};

export function ListSearchToolbar({
  basePath,
  q,
  filterKey,
  filterValue,
  filterOptions,
  placeholder,
}: SearchToolbarProps) {
  const router = useRouter();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const nextQ = String(form.get("q") ?? "").trim();
    const nextFilter = String(form.get(filterKey) ?? "all");
    const params = new URLSearchParams();
    if (nextQ) params.set("q", nextQ);
    if (nextFilter && nextFilter !== "all") params.set(filterKey, nextFilter);
    const qs = params.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-3">
      <label className="min-w-[220px] flex-1 space-y-1 text-sm">
        <span className="text-zinc-400">Search</span>
        <input
          name="q"
          defaultValue={q}
          placeholder={placeholder}
          className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2"
        />
      </label>
      <label className="space-y-1 text-sm">
        <span className="text-zinc-400">Filter</span>
        <select
          name={filterKey}
          defaultValue={filterValue || "all"}
          className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2"
        >
          {filterOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="rounded-lg bg-zinc-800 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
      >
        Apply
      </button>
    </form>
  );
}
