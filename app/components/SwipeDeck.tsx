"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Listing } from "../lib/listings";
import { activeProfile } from "../lib/profile";
import { scoreListing, type ScoredListing } from "../lib/scoring";
import { storage } from "../lib/storage";
import {
  analyzePreferences,
  buildAutoQuery,
  strengthPhrase,
  weaknessPhrase,
} from "../lib/preferences";
import { searchWeb } from "../lib/web-search";
import { logEventClient } from "../lib/events-client";
import { ListingCard } from "./ListingCard";
import { AgentLog, type AgentEvent } from "./AgentLog";
import { ExtractListingPanel } from "./ExtractListingPanel";
import { WebSearchPanel } from "./WebSearchPanel";
import { SavedHomes } from "./SavedHomes";
import { PreferencePanel } from "./PreferencePanel";
import { AgentAnalytics } from "./AgentAnalytics";

type Decision = "liked" | "passed";

let agentEventCounter = 0;
function nextEventId() {
  agentEventCounter += 1;
  return `evt-${Date.now()}-${agentEventCounter}`;
}

export function SwipeDeck({ items }: { items: ScoredListing[] }) {
  const [queue, setQueue] = useState<ScoredListing[]>(items);
  const [liked, setLiked] = useState<ScoredListing[]>([]);
  const [passed, setPassed] = useState<ScoredListing[]>([]);
  const [agentEvents, setAgentEvents] = useState<AgentEvent[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [autoSearchQuery, setAutoSearchQuery] = useState<string | null>(null);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [swipeDir, setSwipeDir] = useState<"liked" | "passed" | null>(null);
  const [hoverDir, setHoverDir] = useState<"liked" | "passed" | null>(null);
  const isAutoSearchingRef = useRef(false);
  const lastAutoSearchAtRef = useRef(0);
  // Incremented after each event log so AgentAnalytics re-queries ClickHouse.
  const [analyticsKey, setAnalyticsKey] = useState(0);
  const bumpAnalytics = useCallback(
    () => setAnalyticsKey((k) => k + 1),
    [],
  );

  // Hydrate from localStorage on mount, then filter the seed queue
  // so already-decided listings don't reappear.
  useEffect(() => {
    const storedLiked = storage.loadLiked();
    const storedPassed = storage.loadPassed();
    setLiked(storedLiked);
    setPassed(storedPassed);

    const decidedIds = new Set<string>([
      ...storedLiked.map((s) => s.listing.id),
      ...storedPassed.map((s) => s.listing.id),
    ]);
    setQueue((prev) => prev.filter((s) => !decidedIds.has(s.listing.id)));
    setHydrated(true);
  }, []);

  // Persist on changes (skipped until after hydration so we don't
  // overwrite stored data with the initial empty arrays).
  useEffect(() => {
    if (hydrated) storage.saveLiked(liked);
  }, [liked, hydrated]);
  useEffect(() => {
    if (hydrated) storage.savePassed(passed);
  }, [passed, hydrated]);

  const preferences = useMemo(
    () => analyzePreferences(liked, passed, activeProfile),
    [liked, passed],
  );

  const current = queue[0];
  const remaining = queue.length;

  const pushAgentEvent = useCallback(
    (kind: AgentEvent["kind"], message: string) => {
      setAgentEvents((prev) =>
        [
          { id: nextEventId(), kind, message, at: Date.now() },
          ...prev,
        ].slice(0, 25),
      );
    },
    [],
  );

  const handleDecision = useCallback(
    (decision: Decision) => {
      if (!current) return;
      const { listing, breakdown, source } = current;
      if (decision === "liked") {
        setLiked((prev) => [current, ...prev]);
        pushAgentEvent(
          "success",
          `Saved ${listing.title} — ${breakdown.total}% match, ${strengthPhrase(breakdown)}.`,
        );
      } else {
        setPassed((prev) => [current, ...prev]);
        pushAgentEvent(
          "info",
          `Passed ${listing.title} — ${weaknessPhrase(breakdown, listing)}.`,
        );
      }
      setQueue((prev) => prev.slice(1));
      // Fire-and-forget ClickHouse logging. Never blocks UI updates.
      logEventClient({
        event_type: decision === "liked" ? "listing_liked" : "listing_passed",
        agent_run_id: listing.agentRunId ?? null,
        listing_id: listing.id,
        listing_title: listing.title,
        source,
        source_url: listing.sourceUrl ?? null,
        score: breakdown.total,
        neighborhood: listing.neighborhood,
        rent: listing.rent,
        commute_minutes: listing.commute.minutes,
        red_flags: listing.redFlags,
        amenities: listing.amenities,
      });
      bumpAnalytics();
    },
    [current, pushAgentEvent, bumpAnalytics],
  );

  const handleExtracted = useCallback(
    (listing: Listing) => {
      const breakdown = scoreListing(listing, activeProfile);
      pushAgentEvent(
        "success",
        `Scored ${listing.title} → ${breakdown.total}% match`,
      );
      setQueue((prev) => [
        { listing, breakdown, source: "extracted" },
        ...prev,
      ]);
    },
    [pushAgentEvent],
  );

  const handleWebListings = useCallback(
    (listings: Listing[]) => {
      const scored: ScoredListing[] = listings.map((listing) => ({
        listing,
        breakdown: scoreListing(listing, activeProfile),
        source: "web" as const,
      }));
      setQueue((prev) => [...scored, ...prev]);
      // A web search just landed → the server logged events. Refresh.
      bumpAnalytics();
    },
    [bumpAnalytics],
  );

  const triggerDecision = useCallback(
    (decision: "liked" | "passed") => {
      if (swipeDir || !current) return;
      setSwipeDir(decision);
      setHoverDir(null);
      setTimeout(() => {
        setSwipeDir(null);
        handleDecision(decision);
      }, 380);
    },
    [swipeDir, current, handleDecision],
  );

  const handleClearAll = () => {
    storage.clearAll();
    setLiked([]);
    setPassed([]);
    setQueue(items);
    setAgentEvents([]);
    pushAgentEvent("info", "Cleared all saved, passed, and session state.");
  };

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "TEXTAREA" || target.tagName === "INPUT")
      ) {
        return;
      }
      if (e.key === "ArrowRight") triggerDecision("liked");
      if (e.key === "ArrowLeft") triggerDecision("passed");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [triggerDecision]);

  // Reset retry counter whenever the queue gains cards (from any source).
  useEffect(() => {
    if (queue.length > 0) setRetryAttempt(0);
  }, [queue.length]);

  // Autonomous preference-driven refill with progressive retry.
  useEffect(() => {
    if (!hydrated) return;
    if (queue.length >= 6) return;
    if (liked.length < 2) return;
    if (isAutoSearchingRef.current) return;

    const now = Date.now();
    // Explicit retries bypass the cooldown; empty queue uses 8 s; otherwise 60 s.
    const cooldown =
      retryAttempt > 0 ? 0 : queue.length === 0 ? 8_000 : 60_000;
    if (now - lastAutoSearchAtRef.current < cooldown) return;

    const query = buildAutoQuery(preferences, activeProfile, liked, retryAttempt);
    if (!query) return;

    isAutoSearchingRef.current = true;
    lastAutoSearchAtRef.current = now;
    setAutoSearchQuery(query);

    const decidedIds = new Set([
      ...liked.map((s) => s.listing.id),
      ...passed.map((s) => s.listing.id),
      ...queue.map((s) => s.listing.id),
    ]);
    const decidedUrls = new Set(
      [...liked, ...passed, ...queue]
        .map((s) => s.listing.sourceUrl)
        .filter((u): u is string => !!u),
    );
    const avgLikedScore = Math.round(
      liked.reduce((sum, s) => sum + s.breakdown.total, 0) / liked.length,
    );
    // Lower the floor on each retry: base−15, base−25, 30, 0
    const scoreFloor = Math.max(0, avgLikedScore - 15 - retryAttempt * 10);

    pushAgentEvent(
      "info",
      retryAttempt > 0
        ? `Widening search (attempt ${retryAttempt + 1})…`
        : `Queue low — searching for listings matching your preferences…`,
    );
    pushAgentEvent("info", `Auto-query: "${query}"`);

    (async () => {
      try {
        const result = await searchWeb(query);

        if (!result.ok) {
          pushAgentEvent("error", `Auto-search failed: ${result.error}`);
          return;
        }

        if (result.listings.length === 0) {
          pushAgentEvent("info", "Auto-search found no new listings — retrying…");
          setTimeout(() => {
            lastAutoSearchAtRef.current = 0;
            setRetryAttempt((r) => Math.min(r + 1, 3));
          }, 5_000);
          return;
        }

        const avgBreakdown = preferences.avgLikedBreakdown;
        const incoming: ScoredListing[] = [];
        for (const listing of result.listings) {
          if (decidedIds.has(listing.id)) continue;
          if (listing.sourceUrl && decidedUrls.has(listing.sourceUrl)) continue;
          const breakdown = scoreListing(listing, activeProfile);
          if (breakdown.total < scoreFloor) continue;
          // Dimension gates only on first attempt; loosen on retries
          if (retryAttempt === 0 && avgBreakdown && liked.length >= 3) {
            if (avgBreakdown.commute >= 22 && breakdown.commute === 0) continue;
            if (avgBreakdown.rent >= 27 && breakdown.rent === 0) continue;
          }
          incoming.push({ listing, breakdown, source: "web" as const });
        }

        if (incoming.length === 0) {
          if (retryAttempt < 3) {
            pushAgentEvent("info", `No matches above ${scoreFloor}% — widening search…`);
            setTimeout(() => {
              lastAutoSearchAtRef.current = 0;
              setRetryAttempt((r) => r + 1);
            }, 5_000);
          } else {
            pushAgentEvent("info", "Couldn't find new matches. Try a manual search above.");
          }
          return;
        }

        setQueue((prev) => {
          const top = prev.slice(0, 1);
          const rest = prev.slice(1);
          const culled =
            liked.length >= 3
              ? rest.filter((s) => {
                  if (s.breakdown.total >= 35) return true;
                  if (preferences.preferredNeighborhoods.length === 0) return true;
                  return preferences.preferredNeighborhoods.includes(
                    s.listing.neighborhood,
                  );
                })
              : rest;
          const culledCount = rest.length - culled.length;
          if (culledCount > 0) {
            setTimeout(
              () =>
                pushAgentEvent(
                  "info",
                  `Removed ${culledCount} low-fit listing${culledCount === 1 ? "" : "s"} from queue.`,
                ),
              0,
            );
          }
          return [...incoming, ...top, ...culled];
        });

        setRetryAttempt(0);
        pushAgentEvent(
          "success",
          `Auto-added ${incoming.length} listing${incoming.length === 1 ? "" : "s"} matched to your taste.`,
        );
        bumpAnalytics();
      } finally {
        isAutoSearchingRef.current = false;
        setAutoSearchQuery(null);
      }
    })();
  }, [queue.length, liked, passed, hydrated, preferences, retryAttempt, pushAgentEvent, bumpAnalytics]);

  return (
    <div className="grid w-full gap-6 lg:grid-cols-[480px_1fr]">
      <div className="flex flex-col gap-4">
        {autoSearchQuery && (
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-200/70 bg-emerald-50/80 px-4 py-3 shadow-sm dark:border-emerald-900/50 dark:bg-emerald-950/40">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-emerald-600 dark:text-emerald-400"
            >
              <circle cx="12" cy="12" r="9" strokeOpacity="0.2" />
              <path d="M21 12a9 9 0 0 0-9-9" />
            </svg>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                Finding more listings based on what you like…
              </p>
              <p className="mt-0.5 truncate text-xs text-emerald-700 dark:text-emerald-400">
                Searching for{" "}
                <span className="font-mono font-medium">
                  &ldquo;{autoSearchQuery}&rdquo;
                </span>
              </p>
            </div>
          </div>
        )}
        <AgentLog events={agentEvents} />
        <WebSearchPanel
          onWebListings={handleWebListings}
          onAgentEvent={pushAgentEvent}
        />

        {current ? (
          <>
            <div
              className="relative w-full"
              style={{
                transform:
                  swipeDir === "liked"
                    ? "translateX(110%) rotate(18deg)"
                    : swipeDir === "passed"
                      ? "translateX(-110%) rotate(-18deg)"
                      : hoverDir === "liked"
                        ? "rotate(3deg)"
                        : hoverDir === "passed"
                          ? "rotate(-3deg)"
                          : "rotate(0deg)",
                opacity: swipeDir ? 0 : 1,
                transition: swipeDir
                  ? "transform 0.38s ease-in, opacity 0.38s ease-in"
                  : "transform 0.2s ease-out",
              }}
            >
              {/* LIKE stamp */}
              {swipeDir === "liked" && (
                <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-3xl bg-emerald-400/20">
                  <div className="-rotate-12 rounded-2xl border-4 border-emerald-500 px-6 py-2">
                    <p className="text-4xl font-black tracking-widest text-emerald-500">
                      LIKE
                    </p>
                  </div>
                </div>
              )}
              {/* NOPE stamp */}
              {swipeDir === "passed" && (
                <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-3xl bg-rose-400/20">
                  <div className="rotate-12 rounded-2xl border-4 border-rose-500 px-6 py-2">
                    <p className="text-4xl font-black tracking-widest text-rose-500">
                      NOPE
                    </p>
                  </div>
                </div>
              )}
              <ListingCard
                listing={current.listing}
                breakdown={current.breakdown}
                source={current.source}
              />
            </div>

            <div className="flex items-center justify-center gap-6">
              <button
                onClick={() => triggerDecision("passed")}
                onMouseEnter={() => setHoverDir("passed")}
                onMouseLeave={() => setHoverDir(null)}
                disabled={!!swipeDir}
                className="group flex h-16 w-16 items-center justify-center rounded-full bg-white text-rose-500 shadow-lg ring-1 ring-black/5 transition hover:scale-105 hover:bg-rose-50 disabled:opacity-50 dark:bg-zinc-800 dark:ring-white/10 dark:hover:bg-zinc-700"
                aria-label="Pass on this listing"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-7 w-7"
                >
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
              <button
                onClick={() => triggerDecision("liked")}
                onMouseEnter={() => setHoverDir("liked")}
                onMouseLeave={() => setHoverDir(null)}
                disabled={!!swipeDir}
                className="group flex h-16 w-16 items-center justify-center rounded-full bg-white text-emerald-500 shadow-lg ring-1 ring-black/5 transition hover:scale-105 hover:bg-emerald-50 disabled:opacity-50 dark:bg-zinc-800 dark:ring-white/10 dark:hover:bg-zinc-700"
                aria-label="Like this listing"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="h-7 w-7"
                >
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              </button>
            </div>

            <p className="text-center text-xs text-zinc-500 dark:text-zinc-400">
              {remaining} listing{remaining === 1 ? "" : "s"} in queue · use
              ←/→ for pass/like
            </p>
          </>
        ) : (
          <div className="flex w-full flex-col items-center gap-5 rounded-3xl bg-white p-10 text-center shadow-xl ring-1 ring-black/5 dark:bg-zinc-900 dark:ring-white/10">
            {autoSearchQuery ? (
              <>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="h-10 w-10 animate-spin text-emerald-500"
                >
                  <circle cx="12" cy="12" r="9" strokeOpacity="0.2" />
                  <path d="M21 12a9 9 0 0 0-9-9" />
                </svg>
                <div>
                  <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
                    Looking for your next match…
                  </h2>
                  <p className="mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
                    Searching for{" "}
                    <span className="font-mono font-medium text-zinc-700 dark:text-zinc-300">
                      &ldquo;{autoSearchQuery}&rdquo;
                    </span>
                  </p>
                </div>
              </>
            ) : liked.length >= 2 ? (
              <>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/40">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5 text-emerald-600 dark:text-emerald-400"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.35-4.35" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
                    Finding more listings…
                  </h2>
                  <p className="mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
                    HomeSwipe is preparing the next search based on what you like. New cards will appear shortly.
                  </p>
                </div>
              </>
            ) : (
              <>
                <p className="text-2xl">🎉</p>
                <div>
                  <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
                    All caught up
                  </h2>
                  <p className="mt-1 max-w-sm text-sm text-zinc-600 dark:text-zinc-400">
                    Like at least 2 listings so HomeSwipe can learn your taste and keep finding matches automatically.
                  </p>
                </div>
                <button
                  onClick={handleClearAll}
                  className="rounded-full bg-zinc-900 px-5 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  Clear all
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <aside className="flex flex-col gap-4">
        <PreferencePanel preferences={preferences} />
        <AgentAnalytics refreshKey={analyticsKey} />
        <SavedHomes items={liked} />
        <button
          onClick={handleClearAll}
          className="inline-flex items-center justify-center gap-2 self-start rounded-full border border-rose-300 bg-white px-4 py-1.5 text-xs font-semibold text-rose-700 shadow-sm transition hover:bg-rose-50 dark:border-rose-900/60 dark:bg-zinc-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
          aria-label="Clear all saved homes, passed listings, and session state"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-3.5 w-3.5"
          >
            <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z" />
          </svg>
          Clear all
          {(liked.length > 0 || passed.length > 0) && (
            <span className="text-rose-500/80">
              ({liked.length + passed.length})
            </span>
          )}
        </button>
      </aside>
    </div>
  );
}
