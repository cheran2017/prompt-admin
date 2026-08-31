import { notFound } from "next/navigation";

import { AdminForm } from "@/components/AdminForm";
import { getAdmin } from "@/lib/store";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditAdminPage({ params }: Props) {
  const { id } = await params;
  const admin = await getAdmin(id);
  if (!admin) notFound();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Edit admin</h1>
        <p className="mt-1 text-sm text-zinc-400">{admin.id}</p>
      </div>
      <AdminForm initial={admin} />
    </div>
  );
}
