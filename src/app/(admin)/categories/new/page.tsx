import Link from "next/link";

import { CategoryForm } from "@/components/CategoryForm";

export default function NewCategoryPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">New category</h1>
        <Link href="/categories" className="text-sm text-zinc-400 hover:text-white">
          Back to list
        </Link>
      </div>
      <CategoryForm />
    </div>
  );
}
