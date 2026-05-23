"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchAnalytics, type Analytics } from "../lib/analytics";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl bg-white px-2.5 py-2 shadow-sm ring-1 ring-black/5 dark:bg-zinc-800 dark:ring-white/10">
      <p className="text-[10px] uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
        {label}
      </p>
      <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-50">
        {value}
      </p>
    </div>
  );
}

export function AgentAnalytics({ refreshKey }: { refreshKey: number }) {
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const next = await fetchAnalytics();
    setData(next);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh, refreshKey]);

  const isUnavailable = !data || data.unavailable;

  return (
    <section className="rounded-2xl bg-white/70 p-4 shadow-sm ring-1 ring-black/5 backdrop-blur dark:bg-zinc-900/70 dark:ring-white/10">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          Agent analytics from ClickHouse
        </h3>
        <button
          onClick={refresh}
          disabled={loading}
          className="text-[10px] font-medium text-emerald-700 underline-offset-2 hover:underline disabled:opacity-50 dark:text-emerald-300"
          aria-label="Refresh analytics"
        >
          {loading ? "…" : "refresh"}
        </button>
      </div>

      {isUnavailable ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Analytics unavailable.
          <span className="ml-1 text-xs text-zinc-400 dark:text-zinc-500">
            Add CLICKHOUSE_* env vars and restart the dev server.
          </span>
        </p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Agent runs" value={data.agentRuns} />
            <Stat label="Sources" value={data.webSourcesChecked} />
            <Stat label="Extracted" value={data.listingsExtracted} />
            <Stat label="Saved" value={data.savedHomes} />
            <Stat label="Passed" value={data.passedHomes} />
            <Stat
              label="Avg saved"
              value={
                data.averageSavedScore != null
                  ? `${data.averageSavedScore}%`
                  : "—"
              }
            />
          </div>
          <dl className="mt-3 space-y-1.5 border-t border-zinc-200 pt-2.5 text-xs dark:border-zinc-700">
            <div className="flex justify-between gap-2">
              <dt className="text-zinc-500 dark:text-zinc-400">Top red flag</dt>
              <dd className="truncate text-right font-medium text-zinc-900 dark:text-zinc-50">
                {data.topRedFlag ?? "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-zinc-500 dark:text-zinc-400">
                Top neighborhood
              </dt>
              <dd className="truncate text-right font-medium text-zinc-900 dark:text-zinc-50">
                {data.topNeighborhood ?? "—"}
              </dd>
            </div>
          </dl>
        </>
      )}
    </section>
  );
}
