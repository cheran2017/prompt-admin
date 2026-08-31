import Link from "next/link";
import { notFound } from "next/navigation";

import { CategoryForm } from "@/components/CategoryForm";
import { getCategory } from "@/lib/store";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditCategoryPage({ params }: Props) {
  const { id } = await params;
  const category = await getCategory(id);
  if (!category) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Edit category</h1>
        <Link href="/categories" className="text-sm text-zinc-400 hover:text-white">
          Back to list
        </Link>
      </div>
      <CategoryForm initial={category} />
    </div>
  );
}
