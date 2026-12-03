import { formatBytes } from "@/lib/format";
import { StorageQuota } from "@/lib/types";

export function StorageBar({ quota }: { quota: StorageQuota | null }) {
  if (!quota || quota.usage == null) {
    return <p className="text-[11px] text-zinc-400">Storage usage unavailable yet.</p>;
  }

  const usage = Number(quota.usage);
  const limit = quota.limit ? Number(quota.limit) : null;
  const pct = limit ? Math.min(100, (usage / limit) * 100) : 0;

  return (
    <div className="w-full">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
        {limit ? (
          <div
            className="h-full rounded-full bg-blue-500 transition-all"
            style={{ width: `${pct}%` }}
          />
        ) : (
          <div className="h-full w-1/4 rounded-full bg-blue-500" />
        )}
      </div>
      <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
        {formatBytes(usage)} {limit ? `of ${formatBytes(limit)} used` : "used · Unlimited plan"}
      </p>
    </div>
  );
}
