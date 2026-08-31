"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import type { Category } from "@/lib/types";

export function CategoriesTable({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function onDelete(id: string) {
    if (!confirm("Delete this category?")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/categories?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        alert(data.error ?? "Could not delete category");
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  if (categories.length === 0) {
    return <p className="text-zinc-400">No categories yet.</p>;
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800">
      <table className="min-w-full divide-y divide-zinc-800 text-left text-sm">
        <thead className="bg-zinc-900 text-zinc-400">
          <tr>
            <th className="px-4 py-3 font-medium">Name</th>
            <th className="px-4 py-3 font-medium">Type</th>
            <th className="px-4 py-3 font-medium">Icon</th>
            <th className="px-4 py-3 font-medium">Sort</th>
            <th className="px-4 py-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800 bg-zinc-950">
          {categories.map((category) => (
            <tr key={category.id}>
              <td className="px-4 py-3">
                <div className="font-medium text-white">{category.name}</div>
                <div className="text-xs text-zinc-500">{category.slug}</div>
              </td>
              <td className="px-4 py-3 capitalize text-zinc-300">{category.type}</td>
              <td className="px-4 py-3 text-zinc-300">{category.icon ?? "tag"}</td>
              <td className="px-4 py-3 text-zinc-300">{category.sortOrder}</td>
              <td className="px-4 py-3">
                <div className="flex gap-2">
                  <Link
                    href={`/categories/${category.id}`}
                    className="rounded-md border border-zinc-700 px-2 py-1 text-xs hover:bg-zinc-800"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={busyId === category.id}
                    onClick={() => onDelete(category.id)}
                    className="rounded-md border border-red-900/60 px-2 py-1 text-xs text-red-300 hover:bg-red-950/40 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
