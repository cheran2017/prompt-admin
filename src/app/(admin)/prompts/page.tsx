import Link from "next/link";

import { ListSearchToolbar, PaginationControls } from "@/components/ListControls";
import { PromptTable } from "@/components/PromptTable";
import { listPromptsAdmin } from "@/lib/store";
import type { PromptType } from "@/lib/types";

type Props = {
  searchParams: Promise<{ q?: string; type?: string; page?: string }>;
};

export default async function PromptsPage({ searchParams }: Props) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const type = (params.type === "image" || params.type === "video" ? params.type : "all") as
    | PromptType
    | "all";
  const page = Math.max(1, Number(params.page) || 1);

  const result = await listPromptsAdmin({ query: q || undefined, type, page, pageSize: 20 });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Prompts</h1>
          <p className="mt-1 text-sm text-zinc-400">{result.total} prompts in catalogue</p>
        </div>
        <Link
          href="/prompts/new"
          className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-zinc-950"
        >
          New prompt
        </Link>
      </div>

      <ListSearchToolbar
        basePath="/prompts"
        q={q}
        filterKey="type"
        filterValue={type}
        filterOptions={[
          { value: "all", label: "All types" },
          { value: "image", label: "Image" },
          { value: "video", label: "Video" },
        ]}
        placeholder="Search title, description, category, id…"
      />

      <PromptTable prompts={result.items} />

      <PaginationControls
        basePath="/prompts"
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        query={{ q: q || undefined, type }}
      />
    </div>
  );
}
