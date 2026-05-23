import Link from "next/link";

function Feature({
  icon,
  title,
  description,
  pill,
  pillColor,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  pill: string;
  pillColor: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-zinc-100 dark:bg-zinc-800">
        {icon}
      </div>
      <div>
        <div className="mb-1 flex items-center gap-2">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            {title}
          </h3>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${pillColor}`}
          >
            {pill}
          </span>
        </div>
        <p className="text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
          {description}
        </p>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="flex min-h-full flex-col bg-white dark:bg-zinc-950">
      {/* Hero */}
      <section className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 py-28 text-center">
        {/* Subtle background glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,theme(colors.emerald.100),transparent)] dark:bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,theme(colors.emerald.950/40),transparent)]"
        />

        {/* Brand pill */}
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-400">
          <span
            aria-hidden
            className="h-1.5 w-1.5 rounded-full bg-emerald-500"
          />
          HomeSwipe Agent
        </span>

        {/* Headline */}
        <h1 className="mt-6 max-w-2xl text-5xl font-bold leading-tight tracking-tight text-zinc-900 dark:text-white sm:text-6xl">
          Find your next apartment —{" "}
          <span className="text-emerald-600 dark:text-emerald-400">
            without the noise.
          </span>
        </h1>

        {/* Subheadline */}
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-zinc-600 dark:text-zinc-400">
          HomeSwipe searches the open web for listings, scores each one against
          your budget and commute, and learns from every swipe to surface better
          matches automatically.
        </p>

        {/* CTA */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/scout"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 active:scale-95"
          >
            Start scouting
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>
          <span className="text-sm text-zinc-400 dark:text-zinc-500">
            No account needed · free to try
          </span>
        </div>
      </section>

      {/* Feature strip */}
      <section className="border-t border-zinc-100 bg-zinc-50 px-6 py-16 dark:border-zinc-800/60 dark:bg-zinc-900/40">
        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-10 sm:grid-cols-3">
          <Feature
            icon={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5 text-sky-600 dark:text-sky-400"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
            }
            title="Searches the open web"
            description="Nimble scans StreetEasy, Zillow, Apartments.com, and more in real time — no curated dataset."
            pill="Nimble"
            pillColor="bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-400"
          />
          <Feature
            icon={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5 text-violet-600 dark:text-violet-400"
              >
                <path d="M12 2a10 10 0 1 0 10 10" />
                <path d="M12 6v6l4 2" />
                <path d="M20 2v4h-4" />
                <path d="M16 2h6v6" />
              </svg>
            }
            title="Extracts the facts"
            description="OpenAI reads messy listing text and returns clean structured data — rent, commute, amenities, red flags."
            pill="OpenAI"
            pillColor="bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-400"
          />
          <Feature
            icon={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5 text-emerald-600 dark:text-emerald-400"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            }
            title="Learns from your swipes"
            description="Every like and pass teaches the agent your taste. It refills the deck automatically with better matches."
            pill="Smart refill"
            pillColor="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
          />
        </div>
      </section>

      {/* How it works */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-2xl">
          <p className="mb-8 text-center text-xs font-semibold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
            How it works
          </p>
          <ol className="space-y-5">
            {[
              {
                n: "1",
                title: "Enter a housing goal",
                body: 'Type something like "Astoria studio under $2,500 near subway" and hit Search.',
              },
              {
                n: "2",
                title: "The agent scouts the web",
                body: "Nimble finds real listing pages. OpenAI extracts rent, commute, amenities, and red flags from each one.",
              },
              {
                n: "3",
                title: "Swipe to train it",
                body: "Like or pass on each card. HomeSwipe learns your budget sweet spot, commute tolerance, and neighborhood taste.",
              },
              {
                n: "4",
                title: "It refills automatically",
                body: "When the deck runs low, the agent builds a smarter query from your swipes and fetches new listings — no button press needed.",
              },
            ].map(({ n, title, body }) => (
              <li key={n} className="flex gap-4">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                  {n}
                </span>
                <div>
                  <p className="font-semibold text-zinc-900 dark:text-zinc-50">
                    {title}
                  </p>
                  <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
                    {body}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-12 text-center">
            <Link
              href="/scout"
              className="inline-flex items-center gap-2 rounded-full bg-zinc-900 px-7 py-3.5 text-base font-semibold text-white transition hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              Open HomeSwipe
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-zinc-100 px-6 py-6 text-center text-xs text-zinc-400 dark:border-zinc-800 dark:text-zinc-600">
        Built with Nimble · OpenAI · ClickHouse
      </footer>
    </div>
  );
}
