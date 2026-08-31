import { notFound } from "next/navigation";

import { PromptForm } from "@/components/PromptForm";
import { getPrompt } from "@/lib/store";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditPromptPage({ params }: Props) {
  const { id } = await params;
  const prompt = await getPrompt(id);
  if (!prompt) notFound();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Edit prompt</h1>
        <p className="mt-1 text-sm text-zinc-400">{prompt.id}</p>
      </div>
      <PromptForm initial={prompt} />
    </div>
  );
}
