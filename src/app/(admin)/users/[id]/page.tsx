import { notFound } from "next/navigation";

import { UserActivityPanel } from "@/components/UserActivityPanel";
import { UserForm } from "@/components/UserForm";
import { StatusBadge } from "@/components/StatusBadge";
import { getUser, getUserActivity } from "@/lib/store";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function UserProfilePage({ params }: Props) {
  const { id } = await params;
  const user = await getUser(id);
  if (!user) notFound();

  const activity = await getUserActivity(id);

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{user.name}</h1>
          <p className="mt-1 text-sm text-zinc-400">
            {user.email} · <span className="font-mono text-xs">{user.id}</span>
          </p>
          <div className="mt-2">
            <StatusBadge status={user.status} />
          </div>
        </div>
      </div>

      <UserActivityPanel activity={activity} />

      <section className="space-y-4">
        <h2 className="text-lg font-medium text-white">Edit profile</h2>
        <UserForm initial={user} />
      </section>
    </div>
  );
}
