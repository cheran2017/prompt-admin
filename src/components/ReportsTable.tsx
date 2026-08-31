"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { PromptReport } from "@/lib/types";

export function ReportsTable({ reports }: { reports: PromptReport[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function setStatus(id: string, status: PromptReport["status"]) {
    setBusyId(id);
    try {
      const res = await fetch("/api/reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) {
        alert("Could not update report");
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  if (reports.length === 0) {
    return <p className="text-zinc-400">No reports yet.</p>;
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800">
      <table className="min-w-full divide-y divide-zinc-800 text-left text-sm">
        <thead className="bg-zinc-900 text-zinc-400">
          <tr>
            <th className="px-4 py-3 font-medium">Prompt</th>
            <th className="px-4 py-3 font-medium">Reason</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Created</th>
            <th className="px-4 py-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800 bg-zinc-950">
          {reports.map((report) => (
            <tr key={report.id}>
              <td className="px-4 py-3 font-mono text-xs text-zinc-300">{report.promptId}</td>
              <td className="px-4 py-3 text-zinc-300">{report.reason}</td>
              <td className="px-4 py-3 capitalize text-zinc-300">{report.status}</td>
              <td className="px-4 py-3 text-zinc-400">
                {new Date(report.createdAt).toLocaleString()}
              </td>
              <td className="px-4 py-3">
                {report.status === "open" ? (
                  <button
                    type="button"
                    disabled={busyId === report.id}
                    onClick={() => setStatus(report.id, "resolved")}
                    className="rounded-md border border-zinc-700 px-2 py-1 text-xs hover:bg-zinc-800 disabled:opacity-50"
                  >
                    Mark resolved
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === report.id}
                    onClick={() => setStatus(report.id, "open")}
                    className="rounded-md border border-zinc-700 px-2 py-1 text-xs hover:bg-zinc-800 disabled:opacity-50"
                  >
                    Reopen
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
