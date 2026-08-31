"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { PromptMediaPreview } from "@/components/PromptMediaPreview";
import type { Prompt } from "@/lib/types";

export function PromptTable({ prompts }: { prompts: Prompt[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function onDelete(id: string) {
    if (!confirm("Delete this prompt?")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/prompts?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) {
        alert("Could not delete prompt");
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800">
      <table className="min-w-full divide-y divide-zinc-800 text-left text-sm">
        <thead className="bg-zinc-900 text-zinc-400">
          <tr>
            <th className="px-4 py-3 font-medium">Preview</th>
            <th className="px-4 py-3 font-medium">Title</th>
            <th className="px-4 py-3 font-medium">Type</th>
            <th className="px-4 py-3 font-medium">Category</th>
            <th className="px-4 py-3 font-medium">Flags</th>
            <th className="px-4 py-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800 bg-zinc-950">
          {prompts.map((prompt) => (
            <tr key={prompt.id}>
              <td className="px-4 py-3">
                <PromptMediaPreview
                  src={prompt.thumbnail}
                  alt={prompt.title}
                  size="sm"
                />
              </td>
              <td className="px-4 py-3">
                <div className="font-medium text-white">{prompt.title}</div>
                <div className="text-xs text-zinc-500">{prompt.id}</div>
              </td>
              <td className="px-4 py-3 capitalize text-zinc-300">{prompt.type}</td>
              <td className="px-4 py-3 text-zinc-300">{prompt.category}</td>
              <td className="px-4 py-3 text-zinc-300">
                {prompt.isPremium ? "Premium" : "Free"}
                {prompt.featured ? " · Featured" : ""}
              </td>
              <td className="px-4 py-3">
                <div className="flex gap-2">
                  <Link
                    href={`/prompts/${prompt.id}`}
                    className="rounded-md border border-zinc-700 px-2 py-1 text-xs hover:bg-zinc-800"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={busyId === prompt.id}
                    onClick={() => onDelete(prompt.id)}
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
