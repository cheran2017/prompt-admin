import Link from "next/link";

import { CategoriesTable } from "@/components/CategoriesTable";
import { listCategories } from "@/lib/store";

export default async function CategoriesPage() {
  const categories = await listCategories();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Categories</h1>
          <p className="mt-1 text-sm text-zinc-400">{categories.length} categories in catalogue</p>
        </div>
        <Link
          href="/categories/new"
          className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-zinc-950"
        >
          New category
        </Link>
      </div>
      <CategoriesTable categories={categories} />
    </div>
  );
}
