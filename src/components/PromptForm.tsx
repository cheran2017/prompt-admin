"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { PromptMediaPreview } from "@/components/PromptMediaPreview";
import { PROMPT_STATUSES, type Category, type Prompt, type PromptStatus, type PromptType } from "@/lib/types";

type Props = {
  initial?: Prompt | null;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function PromptForm({ initial }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [type, setType] = useState<PromptType>(initial?.type ?? "image");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [promptText, setPromptText] = useState(initial?.promptText ?? "");
  const [thumbnail, setThumbnail] = useState(initial?.thumbnail ?? "");
  const [exampleOutput, setExampleOutput] = useState(initial?.exampleOutput ?? "");
  const [tags, setTags] = useState((initial?.tags ?? []).join(", "));
  const [isPremium, setIsPremium] = useState(Boolean(initial?.isPremium));
  const [featured, setFeatured] = useState(Boolean(initial?.featured));
  const [status, setStatus] = useState<PromptStatus>(initial?.status ?? "published");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/categories");
        if (!res.ok) return;
        const data = (await res.json()) as Category[];
        if (!cancelled) setAllCategories(data);
      } finally {
        if (!cancelled) setLoadingCategories(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(
    () => allCategories.filter((item) => item.type === type),
    [allCategories, type],
  );

  useEffect(() => {
    if (loadingCategories) return;
    if (categories.length === 0) {
      setCategory("");
      return;
    }
    if (!categories.some((item) => item.name === category)) {
      setCategory(categories[0].name);
    }
  }, [categories, category, loadingCategories]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");

    if (!category) {
      setError("Select a category (create one under Categories first)");
      setSaving(false);
      return;
    }

    const payload: Partial<Prompt> = {
      id: initial?.id ?? `${type === "video" ? "vid" : "img"}-${slugify(title) || "prompt"}`,
      title,
      description,
      type,
      category,
      promptText,
      thumbnail: thumbnail || undefined,
      exampleOutput: exampleOutput || undefined,
      tags: tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      isPremium,
      featured,
      status,
      variables: initial?.variables ?? [],
      supportedProviders: type === "video" ? ["gemini"] : ["chatgpt"],
    };

    try {
      const res = await fetch("/api/prompts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Could not save prompt");
        return;
      }
      router.push("/prompts");
      router.refresh();
    } catch {
      setError("Could not save prompt");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="text-zinc-300">Title</span>
          <input
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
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
        <label className="space-y-1 text-sm md:col-span-2">
          <span className="text-zinc-300">Description</span>
          <textarea
            className="min-h-20 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-zinc-300">Category</span>
          <select
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
            disabled={loadingCategories || categories.length === 0}
          >
            {categories.length === 0 ? (
              <option value="">No categories for this type</option>
            ) : (
              categories.map((item) => (
                <option key={item.id} value={item.name}>
                  {item.name}
                </option>
              ))
            )}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-zinc-300">Thumbnail URL</span>
          <input
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2"
            value={thumbnail}
            onChange={(e) => setThumbnail(e.target.value)}
            placeholder="https://..."
          />
          <span className="text-xs text-zinc-500">Preferred 800 × 1000 px (portrait, ~4:5). Minimum 800px wide.</span>
          <div className="pt-2">
            <PromptMediaPreview src={thumbnail} alt={`${title || "Prompt"} thumbnail`} size="md" />
          </div>
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-zinc-300">Example output URL</span>
          <input
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2"
            value={exampleOutput}
            onChange={(e) => setExampleOutput(e.target.value)}
            placeholder="https://..."
          />
          <span className="text-xs text-zinc-500">Preferred 1200 × 800 px (landscape). Minimum 1200px wide.</span>
          <div className="pt-2">
            <PromptMediaPreview
              src={exampleOutput}
              alt={`${title || "Prompt"} example output`}
              size="lg"
              aspect="landscape"
            />
          </div>
        </label>
        <label className="space-y-1 text-sm md:col-span-2">
          <span className="text-zinc-300">Prompt text</span>
          <textarea
            className="min-h-32 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-sm"
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            required
          />
        </label>
        <label className="space-y-1 text-sm md:col-span-2">
          <span className="text-zinc-300">Tags (comma separated)</span>
          <input
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={isPremium} onChange={(e) => setIsPremium(e.target.checked)} />
          Premium catalog flag
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
          Featured
        </label>
        <label className="flex items-center gap-2">
          <span className="text-zinc-300">Status</span>
          <select
            className="rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1"
            value={status}
            onChange={(e) => setStatus(e.target.value as PromptStatus)}
          >
            {PROMPT_STATUSES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error ? <p className="text-sm text-red-400">{error}</p> : null}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-amber-400 px-4 py-2 font-semibold text-zinc-950 disabled:opacity-60"
        >
          {saving ? "Saving…" : initial ? "Update prompt" : "Create prompt"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/prompts")}
          className="rounded-lg border border-zinc-700 px-4 py-2 text-zinc-300"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
