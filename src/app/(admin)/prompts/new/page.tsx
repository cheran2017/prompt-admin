import { PromptForm } from "@/components/PromptForm";

export default function NewPromptPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">New prompt</h1>
        <p className="mt-1 text-sm text-zinc-400">Add a prompt to the PromptVault catalogue.</p>
      </div>
      <PromptForm />
    </div>
  );
}
