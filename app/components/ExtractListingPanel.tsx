"use client";

import { useState } from "react";
import type { Listing } from "../lib/listings";
import { extractListing } from "../lib/extract";

type Props = {
  onExtracted: (listing: Listing) => void;
  onAgentEvent: (kind: "info" | "success" | "error", message: string) => void;
};

const SAMPLE_TEXT = `Spacious studio in Astoria near the N/W train. Rent is $2,275/month. Laundry in building, elevator, lots of natural light. Around 36 minutes to Times Square. Broker fee may apply. Heat and hot water included. Available June 1.`;

export function ExtractListingPanel({ onExtracted, onAgentEvent }: Props) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    setError(null);
    if (!text.trim()) {
      setError("Paste listing text first.");
      return;
    }
    setLoading(true);
    onAgentEvent("info", "Extracting listing with OpenAI…");

    const result = await extractListing(text);

    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      onAgentEvent("error", result.error);
      return;
    }

    onAgentEvent(
      "success",
      `New listing extracted and scored: ${result.listing.title}`,
    );
    onExtracted(result.listing);
    setText("");
  }

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 dark:bg-zinc-900 dark:ring-white/10">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            Extract a listing
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Paste messy listing text · OpenAI extracts the facts · scoring runs locally.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setText(SAMPLE_TEXT)}
          className="shrink-0 text-[11px] font-medium text-emerald-600 underline-offset-2 hover:underline dark:text-emerald-400"
        >
          Use sample
        </button>
      </div>

      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (error) setError(null);
        }}
        placeholder="Paste a Craigslist / StreetEasy / Zillow listing here…"
        rows={5}
        disabled={loading}
        className="w-full resize-y rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50 dark:placeholder:text-zinc-500"
      />

      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-xs text-rose-600 dark:text-rose-400" aria-live="polite">
          {error ?? ""}
        </p>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-zinc-900 px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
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
              OpenAI is extracting…
            </>
          ) : (
            "Analyze listing"
          )}
        </button>
      </div>
    </div>
  );
}
