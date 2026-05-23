"use client";

import { useState } from "react";
import type { Listing } from "../lib/listings";
import { searchWeb } from "../lib/web-search";

type Props = {
  onWebListings: (listings: Listing[], runId: string, query: string) => void;
  onAgentEvent: (
    kind: "info" | "success" | "error",
    message: string,
  ) => void;
};

const SAMPLE_QUERY = "Astoria studio under 2500 near subway";

export function WebSearchPanel({ onWebListings, onAgentEvent }: Props) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRun, setLastRun] = useState<{
    found: number;
    added: number;
  } | null>(null);

  function runDemoFlow() {
    setQuery(SAMPLE_QUERY);
    onAgentEvent(
      "info",
      "Demo flow started: filling sample query and searching the open web.",
    );
    // Pass the value explicitly so we don't race React's state update.
    handleSubmit(SAMPLE_QUERY);
  }

  async function handleSubmit(overrideQuery?: string) {
    setError(null);
    setLastRun(null);
    const q = (overrideQuery ?? query).trim();
    if (!q) {
      setError("Enter a search query first.");
      return;
    }

    setLoading(true);
    onAgentEvent("info", `Searching the open web for ${q}…`);

    const result = await searchWeb(q);

    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      onAgentEvent("error", result.error);
      return;
    }

    onAgentEvent(
      "info",
      `Nimble found ${result.sourcesFound} web source${
        result.sourcesFound === 1 ? "" : "s"
      }.`,
    );
    if (result.listings.length === 0) {
      const msg =
        result.warnings[0] ??
        "No listings extracted from those sources.";
      setError(msg);
      onAgentEvent("error", msg);
      setLastRun({ found: result.sourcesFound, added: 0 });
      return;
    }

    onAgentEvent("info", "Extracting listing facts with OpenAI…");
    onWebListings(result.listings, result.runId, result.query);
    onAgentEvent(
      "success",
      `Added ${result.listings.length} web-sourced listing${
        result.listings.length === 1 ? "" : "s"
      } to the deck.`,
    );
    setLastRun({
      found: result.sourcesFound,
      added: result.listings.length,
    });
    for (const w of result.warnings.slice(0, 2)) {
      onAgentEvent("info", w);
    }
  }

  return (
    <div className="rounded-2xl border border-sky-200/60 bg-sky-50/60 p-4 shadow-sm dark:border-sky-900/40 dark:bg-sky-950/30">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            Find listings from the web
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            Nimble searches the open web · OpenAI structures each result · scoring runs locally.
          </p>
        </div>
        <button
          type="button"
          onClick={runDemoFlow}
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
          title="Fill the sample query and start the search automatically"
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-3 w-3"
            aria-hidden
          >
            <path d="M8 5v14l11-7z" />
          </svg>
          Run demo flow
        </button>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !loading) handleSubmit();
          }}
          placeholder="e.g. Astoria studio under 2500 near subway"
          disabled={loading}
          className="flex-1 rounded-xl border border-sky-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 disabled:opacity-60 dark:border-sky-800 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500"
        />
        <button
          type="button"
          onClick={() => handleSubmit()}
          disabled={loading}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <svg
                viewBox="0 0 24 24"
                className="h-3 w-3 animate-spin"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
              >
                <circle cx="12" cy="12" r="9" strokeOpacity="0.25" />
                <path d="M21 12a9 9 0 0 0-9-9" strokeLinecap="round" />
              </svg>
              Nimble is searching…
            </>
          ) : (
            "Search web"
          )}
        </button>
      </div>

      <div
        className="mt-2 flex min-h-[1.25rem] items-center justify-between text-xs"
        aria-live="polite"
      >
        <p className="text-rose-600 dark:text-rose-400">{error ?? ""}</p>
        {lastRun && !error && (
          <p className="text-sky-700 dark:text-sky-300">
            Found {lastRun.found} source{lastRun.found === 1 ? "" : "s"} ·
            added {lastRun.added}
          </p>
        )}
      </div>
    </div>
  );
}
