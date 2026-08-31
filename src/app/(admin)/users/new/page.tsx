import { UserForm } from "@/components/UserForm";

export default function NewUserPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">New app user</h1>
        <p className="mt-1 text-sm text-zinc-400">Create a PromptVault app account record.</p>
      </div>
      <UserForm />
    </div>
  );
}
