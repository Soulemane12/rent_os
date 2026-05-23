"use client";

import type { Preferences } from "../lib/preferences";

export function PreferencePanel({ preferences }: { preferences: Preferences }) {
  const {
    insightSentences,
    avgLikedRent,
    avgLikedCommute,
    riskAvoidance,
  } = preferences;

  return (
    <section className="rounded-2xl bg-white/70 p-4 shadow-sm ring-1 ring-black/5 backdrop-blur dark:bg-zinc-900/70 dark:ring-white/10">
      <div className="mb-3 flex items-baseline justify-between">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          What HomeSwipe learned
        </h3>
        <span className="text-[10px] uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
          deterministic
        </span>
      </div>

      {insightSentences.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Start swiping to build a preference profile.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {insightSentences.map((s) => (
            <li
              key={s}
              className="flex gap-2 text-sm text-zinc-700 dark:text-zinc-200"
            >
              <span aria-hidden className="text-emerald-500">
                ◆
              </span>
              <span>{s}</span>
            </li>
          ))}
        </ul>
      )}

      {(avgLikedRent != null ||
        avgLikedCommute != null ||
        riskAvoidance != null) && (
        <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-zinc-200 pt-3 text-center text-xs dark:border-zinc-700">
          <div>
            <dt className="text-[10px] uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
              Avg rent
            </dt>
            <dd className="font-semibold text-zinc-900 dark:text-zinc-50">
              {avgLikedRent != null ? `$${avgLikedRent.toLocaleString()}` : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
              Avg commute
            </dt>
            <dd className="font-semibold text-zinc-900 dark:text-zinc-50">
              {avgLikedCommute != null ? `${avgLikedCommute} min` : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
              Risk avoidance
            </dt>
            <dd className="font-semibold text-zinc-900 dark:text-zinc-50">
              {riskAvoidance ?? "—"}
            </dd>
          </div>
        </dl>
      )}
    </section>
  );
}
