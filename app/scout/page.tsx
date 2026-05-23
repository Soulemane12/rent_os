import { listings } from "../lib/listings";
import { activeProfile } from "../lib/profile";
import { scoreListing } from "../lib/scoring";
import { SwipeDeck } from "../components/SwipeDeck";

export default function ScoutPage() {
  const scored = listings.map((listing) => ({
    listing,
    breakdown: scoreListing(listing, activeProfile),
    source: "seed" as const,
  }));

  return (
    <div className="flex flex-1 flex-col bg-gradient-to-b from-zinc-50 via-white to-zinc-100 dark:from-black dark:via-zinc-950 dark:to-zinc-900">
      <header className="mx-auto w-full max-w-6xl px-6 pt-10">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
              HomeSwipe Agent
            </p>
            <h1 className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-50 sm:text-3xl">
              Your AI apartment scout
            </h1>
            <p className="mt-1 max-w-xl text-sm text-zinc-600 dark:text-zinc-400">
              Pulled 10 listings under $3K with a commute under 45 min. The
              agent scored each one, flagged risks, and explained the fit.
            </p>
          </div>
          <div className="hidden shrink-0 rounded-2xl bg-white px-4 py-3 text-right shadow-sm ring-1 ring-black/5 dark:bg-zinc-900 dark:ring-white/10 sm:block">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Active profile
            </p>
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
              {activeProfile.label}
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
        <SwipeDeck items={scored} />
      </main>

      <footer className="mx-auto w-full max-w-6xl px-6 pb-8 text-center text-xs text-zinc-500 dark:text-zinc-500">
        Demo data · the agent does the thinking layer, not just listings.
      </footer>
    </div>
  );
}
