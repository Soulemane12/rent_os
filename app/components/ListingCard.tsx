import Image from "next/image";
import type { Listing } from "../lib/listings";
import { SCORE_MAX, type ScoreBreakdown } from "../lib/scoring";

function scoreTone(score: number) {
  if (score >= 85) return "bg-emerald-500 text-white";
  if (score >= 75) return "bg-lime-500 text-zinc-900";
  if (score >= 65) return "bg-amber-500 text-zinc-900";
  return "bg-rose-500 text-white";
}

function BreakdownRow({
  label,
  value,
  max,
  isPenalty = false,
}: {
  label: string;
  value: number;
  max: number;
  isPenalty?: boolean;
}) {
  const pct = max === 0 ? 0 : Math.min(100, (Math.abs(value) / max) * 100);
  const barColor = isPenalty
    ? "bg-rose-500"
    : value === max
      ? "bg-emerald-500"
      : value >= max * 0.6
        ? "bg-lime-500"
        : value > 0
          ? "bg-amber-500"
          : "bg-zinc-300 dark:bg-zinc-700";

  return (
    <div className="grid grid-cols-[68px_1fr_56px] items-center gap-2 text-xs">
      <span className="text-zinc-600 dark:text-zinc-400">{label}</span>
      <div className="h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
        <div
          className={`h-full rounded-full ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span
        className={`text-right font-mono tabular-nums ${
          isPenalty
            ? "text-rose-600 dark:text-rose-400"
            : "text-zinc-700 dark:text-zinc-200"
        }`}
      >
        {isPenalty ? value : `${value}/${max}`}
      </span>
    </div>
  );
}

export function ListingCard({
  listing,
  breakdown,
  source = "seed",
}: {
  listing: Listing;
  breakdown: ScoreBreakdown;
  source?: "seed" | "extracted" | "web";
}) {
  const commuteMinutes = listing.commute.minutes;
  const commuteDestination = listing.commute.destination;
  const sourcePill =
    source === "web"
      ? {
          label: "Web sourced",
          className:
            "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
        }
      : source === "extracted"
        ? {
            label: "AI extracted",
            className:
              "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
          }
        : null;
  return (
    <article className="overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-black/5 dark:bg-zinc-900 dark:ring-white/10">
      <div className="relative h-72 w-full">
        <Image
          src={listing.imageUrl}
          alt={listing.title}
          fill
          sizes="(max-width: 768px) 100vw, 480px"
          className="object-cover"
          priority
        />
        <div className="absolute right-4 top-4">
          <div
            className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold shadow-md ${scoreTone(
              breakdown.total,
            )}`}
          >
            <span className="text-xs uppercase tracking-wide opacity-80">
              Match
            </span>
            <span className="text-base">{breakdown.total}%</span>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 text-white">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <p className="text-2xl font-bold leading-tight">
                ${listing.rent.toLocaleString()}
                <span className="text-sm font-normal opacity-80">/mo</span>
              </p>
              <p className="text-sm opacity-90">
                {listing.neighborhood} · {listing.bedrooms}
              </p>
            </div>
            <p className="text-right text-xs opacity-90">
              {commuteMinutes == null ? "— min" : `${commuteMinutes} min`}
              <br />
              {commuteDestination == null
                ? "commute TBD"
                : `to ${commuteDestination}`}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            {listing.title}
          </h2>
          {sourcePill && (
            <span
              className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${sourcePill.className}`}
            >
              {sourcePill.label}
            </span>
          )}
        </div>

        {source === "web" && listing.sourceUrl && (
          <div className="rounded-xl border border-sky-200/60 bg-sky-50/60 p-2.5 text-xs dark:border-sky-900/40 dark:bg-sky-950/30">
            <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-300">
              Source · Nimble + OpenAI
            </p>
            <p className="truncate text-zinc-700 dark:text-zinc-200">
              {listing.sourceTitle ?? listing.sourceUrl}
            </p>
            <a
              href={listing.sourceUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-0.5 inline-block font-medium text-sky-700 underline-offset-2 hover:underline dark:text-sky-300"
            >
              View source ↗
            </a>
          </div>
        )}

        <section className="rounded-2xl bg-zinc-50 p-3 dark:bg-zinc-800/50">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Why HomeSwipe scored this
            </h3>
            <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
              total {breakdown.total}%
            </span>
          </div>
          <div className="space-y-1.5">
            <BreakdownRow
              label="Rent"
              value={breakdown.rent}
              max={SCORE_MAX.rent}
            />
            <BreakdownRow
              label="Commute"
              value={breakdown.commute}
              max={SCORE_MAX.commute}
            />
            <BreakdownRow
              label="Amenities"
              value={breakdown.amenities}
              max={SCORE_MAX.amenities}
            />
            <BreakdownRow
              label="Lifestyle"
              value={breakdown.lifestyle}
              max={SCORE_MAX.lifestyle}
            />
            <BreakdownRow
              label="Risk"
              value={breakdown.risk}
              max={SCORE_MAX.risk}
              isPenalty
            />
          </div>
          <p className="mt-3 border-t border-zinc-200 pt-2.5 text-sm leading-snug text-zinc-700 dark:border-zinc-700 dark:text-zinc-300">
            {breakdown.summary}
          </p>
        </section>

        <section>
          <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-rose-600 dark:text-rose-400">
            Red flags
          </h3>
          {listing.redFlags.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              None detected.
            </p>
          ) : (
            <ul className="space-y-1 text-sm text-zinc-700 dark:text-zinc-300">
              {listing.redFlags.map((flag) => (
                <li key={flag} className="flex gap-2">
                  <span aria-hidden className="text-rose-500">
                    ⚠
                  </span>
                  <span>{flag}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Amenities
          </h3>
          <ul className="flex flex-wrap gap-1.5">
            {listing.amenities.map((a) => (
              <li
                key={a}
                className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
              >
                {a}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  );
}
