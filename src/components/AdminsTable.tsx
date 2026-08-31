"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { StatusBadge } from "@/components/StatusBadge";
import { USER_STATUSES, type AdminUser, type UserStatus } from "@/lib/types";

export function AdminsTable({ admins }: { admins: AdminUser[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function setStatus(id: string, status: UserStatus) {
    setBusyId(id);
    try {
      const res = await fetch("/api/admins", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        alert(data.error ?? "Could not update admin status");
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function onDelete(id: string) {
    if (!confirm("Delete this admin user?")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/admins?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        alert(data.error ?? "Could not delete admin");
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  if (admins.length === 0) {
    return <p className="text-zinc-400">No admin users yet.</p>;
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800">
      <table className="min-w-full divide-y divide-zinc-800 text-left text-sm">
        <thead className="bg-zinc-900 text-zinc-400">
          <tr>
            <th className="px-4 py-3 font-medium">Name</th>
            <th className="px-4 py-3 font-medium">Email</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Created</th>
            <th className="px-4 py-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800 bg-zinc-950">
          {admins.map((admin) => (
            <tr key={admin.id}>
              <td className="px-4 py-3">
                <div className="font-medium text-white">{admin.name}</div>
                <div className="text-xs text-zinc-500">{admin.id}</div>
              </td>
              <td className="px-4 py-3 text-zinc-300">{admin.email}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <StatusBadge status={admin.status} />
                  <select
                    className="rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs"
                    value={admin.status}
                    disabled={busyId === admin.id}
                    onChange={(event) => setStatus(admin.id, event.target.value as UserStatus)}
                  >
                    {USER_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </td>
              <td className="px-4 py-3 text-zinc-400">{new Date(admin.createdAt).toLocaleString()}</td>
              <td className="px-4 py-3">
                <div className="flex gap-2">
                  <Link
                    href={`/admins/${admin.id}`}
                    className="rounded-md border border-zinc-700 px-2 py-1 text-xs hover:bg-zinc-800"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={busyId === admin.id}
                    onClick={() => onDelete(admin.id)}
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
