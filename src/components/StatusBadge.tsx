import type { UserStatus } from "@/lib/types";

const styles: Record<UserStatus, string> = {
  active: "border-emerald-800 bg-emerald-950 text-emerald-300",
  deactive: "border-zinc-700 bg-zinc-800 text-zinc-300",
  blocked: "border-red-900 bg-red-950 text-red-300",
};

export function StatusBadge({ status }: { status: UserStatus }) {
  return (
    <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs capitalize ${styles[status]}`}>
      {status}
    </span>
  );
}
