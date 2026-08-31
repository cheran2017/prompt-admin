"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

import type { Category, PromptType } from "@/lib/types";

type Props = {
  initial?: Category | null;
};

export function CategoryForm({ initial }: Props) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [type, setType] = useState<PromptType>(initial?.type ?? "image");
  const [icon, setIcon] = useState(initial?.icon ?? "tag");
  const [sortOrder, setSortOrder] = useState(String(initial?.sortOrder ?? 0));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: initial?.id,
          name,
          type,
          icon: icon.trim() || null,
          sortOrder: Number(sortOrder) || 0,
        }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Could not save category");
        return;
      }
      router.push("/categories");
      router.refresh();
    } catch {
      setError("Could not save category");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="text-zinc-300">Name</span>
          <input
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-zinc-300">Type</span>
          <select
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2"
            value={type}
            onChange={(e) => setType(e.target.value as PromptType)}
          >
            <option value="image">Image</option>
            <option value="video">Video</option>
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-zinc-300">Icon (FontAwesome name)</span>
          <input
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2"
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            placeholder="tag"
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-zinc-300">Sort order</span>
          <input
            type="number"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          />
        </label>
      </div>

      {error ? <p className="text-sm text-red-400">{error}</p> : null}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-amber-400 px-4 py-2 font-semibold text-zinc-950 disabled:opacity-60"
        >
          {saving ? "Saving…" : initial ? "Update category" : "Create category"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/categories")}
          className="rounded-lg border border-zinc-700 px-4 py-2 text-zinc-300"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
