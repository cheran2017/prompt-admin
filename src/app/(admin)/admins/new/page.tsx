import { AdminForm } from "@/components/AdminForm";

export default function NewAdminPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">New admin</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Only active admins can sign in to the panel. Deactive and blocked accounts are locked out.
        </p>
      </div>
      <AdminForm />
    </div>
  );
}
