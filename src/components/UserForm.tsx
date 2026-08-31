"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

import { USER_STATUSES, type User, type UserStatus } from "@/lib/types";

type Props = {
  initial?: User | null;
};

export function UserForm({ initial }: Props) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [status, setStatus] = useState<UserStatus>(initial?.status ?? "active");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: initial?.id,
          name,
          email,
          status,
        }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Could not save user");
        return;
      }
      router.push("/users");
      router.refresh();
    } catch {
      setError("Could not save user");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="text-zinc-300">Name</span>
          <input
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-zinc-300">Email</span>
          <input
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            required
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-zinc-300">Status</span>
          <select
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 capitalize"
            value={status}
            onChange={(e) => setStatus(e.target.value as UserStatus)}
          >
            {USER_STATUSES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error ? <p className="text-sm text-red-400">{error}</p> : null}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-amber-400 px-4 py-2 font-semibold text-zinc-950 disabled:opacity-60"
        >
          {saving ? "Saving…" : initial ? "Update user" : "Create user"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/users")}
          className="rounded-lg border border-zinc-700 px-4 py-2 text-zinc-300"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
