"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { StatusBadge } from "@/components/StatusBadge";
import { USER_STATUSES, type UserStatus, type UserWithActivityCounts } from "@/lib/types";

export function UsersTable({ users }: { users: UserWithActivityCounts[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function setStatus(id: string, status: UserStatus) {
    setBusyId(id);
    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) {
        alert("Could not update user status");
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function onDelete(id: string) {
    if (!confirm("Delete this app user?")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/users?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) {
        alert("Could not delete user");
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  if (users.length === 0) {
    return <p className="text-zinc-400">No app users yet.</p>;
  }

  return (
    <div className="overflow-x-auto overflow-hidden rounded-2xl border border-zinc-800">
      <table className="min-w-full divide-y divide-zinc-800 text-left text-sm">
        <thead className="bg-zinc-900 text-zinc-400">
          <tr>
            <th className="px-4 py-3 font-medium">Name</th>
            <th className="px-4 py-3 font-medium">Email</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Favorites</th>
            <th className="px-4 py-3 font-medium">Unlocked</th>
            <th className="px-4 py-3 font-medium">Reports</th>
            <th className="px-4 py-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800 bg-zinc-950">
          {users.map((user) => (
            <tr key={user.id}>
              <td className="px-4 py-3">
                <div className="font-medium text-white">{user.name}</div>
                <div className="text-xs text-zinc-500">{user.id}</div>
              </td>
              <td className="px-4 py-3 text-zinc-300">{user.email}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <StatusBadge status={user.status} />
                  <select
                    className="rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs"
                    value={user.status}
                    disabled={busyId === user.id}
                    onChange={(event) => setStatus(user.id, event.target.value as UserStatus)}
                  >
                    {USER_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </td>
              <td className="px-4 py-3 text-zinc-300">{user.favoriteCount}</td>
              <td className="px-4 py-3 text-zinc-300">{user.unlockCount}</td>
              <td className="px-4 py-3 text-zinc-300">{user.reportCount}</td>
              <td className="px-4 py-3">
                <div className="flex gap-2">
                  <Link
                    href={`/users/${user.id}`}
                    className="rounded-md border border-zinc-700 px-2 py-1 text-xs hover:bg-zinc-800"
                  >
                    Profile
                  </Link>
                  <button
                    type="button"
                    disabled={busyId === user.id}
                    onClick={() => onDelete(user.id)}
                    className="rounded-md border border-red-900/60 px-2 py-1 text-xs text-red-300 hover:bg-red-950/40 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
