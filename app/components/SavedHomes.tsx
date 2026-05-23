"use client";

import type { ScoredListing } from "../lib/scoring";
import { strengthPhrase } from "../lib/preferences";

export function SavedHomes({ items }: { items: ScoredListing[] }) {
  return (
    <section className="rounded-2xl bg-white/70 p-4 shadow-sm ring-1 ring-black/5 backdrop-blur dark:bg-zinc-900/70 dark:ring-white/10">
      <div className="mb-3 flex items-baseline justify-between">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          Saved homes
        </h3>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          {items.length} saved
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          No saved homes yet. Like a listing to build your shortlist.
        </p>
      ) : (
        <ul className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
          {items.map(({ listing, breakdown, source }) => {
            const mainRisk = listing.redFlags[0] ?? null;
            const reason = strengthPhrase(breakdown);
            return (
              <li
                key={listing.id}
                className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-black/5 dark:bg-zinc-800 dark:ring-white/10"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                      {listing.title}
                    </p>
                    <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                      ${listing.rent.toLocaleString()} · {listing.neighborhood}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                      {breakdown.total}%
                    </span>
                    <span className="text-[10px] uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
                      {source === "web"
                        ? "Web sourced"
                        : source === "extracted"
                          ? "AI extracted"
                          : "Seed"}
                    </span>
                  </div>
                </div>
                <div className="mt-2 space-y-0.5 text-xs">
                  <p className="text-emerald-700 dark:text-emerald-300">
                    <span aria-hidden>✓ </span>
                    {reason}
                  </p>
                  {mainRisk && (
                    <p className="text-rose-600 dark:text-rose-400">
                      <span aria-hidden>⚠ </span>
                      {mainRisk}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
