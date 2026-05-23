import Nimble from "@nimble-way/nimble-js";
import {
  extractListingFromText,
  getLLMClient,
} from "../../lib/openai-extract";
import type { Listing } from "../../lib/listings";
import { logEvents } from "../../lib/clickhouse";
import { buildEvent, type HomeSwipeEvent } from "../../lib/events";

export const runtime = "nodejs";

const MAX_QUERY_LENGTH = 300;
const MAX_RESULTS = 5;
const REAL_ESTATE_KEYWORDS = [
  "apartment",
  "studio",
  "1br",
  "2br",
  "rent",
  "rental",
  "lease",
  "bedroom",
];

function json(body: unknown, status = 200) {
  return Response.json(body, { status });
}

function runId(): string {
  return `web-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function looksLikeListing(parts: {
  title: string;
  description: string;
  content: string;
}): boolean {
  const haystack = `${parts.title}\n${parts.description}\n${parts.content}`.toLowerCase();
  return REAL_ESTATE_KEYWORDS.some((k) => haystack.includes(k));
}

function buildSourcePrompt(result: {
  title: string;
  url: string;
  description: string;
  content: string;
}): string {
  const body = (result.content || "").slice(0, 4000);
  return `Source title: ${result.title}
Source URL: ${result.url}
Result snippet: ${result.description}${
    body
      ? `\n\nPage content:\n${body}`
      : "\n\n(No full page content available. Extract facts from the title + URL + snippet only. If rent or neighborhood is not present, return values that will cause downstream validation to skip this listing.)"
  }`;
}

export async function POST(request: Request) {
  let body: { query?: unknown; sessionId?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Request body must be JSON." }, 400);
  }

  const query = typeof body.query === "string" ? body.query.trim() : "";
  if (!query) {
    return json({ error: "Enter a search query first." }, 400);
  }
  if (query.length > MAX_QUERY_LENGTH) {
    return json(
      { error: `Query is too long (${MAX_QUERY_LENGTH} character max).` },
      400,
    );
  }
  const sessionId =
    typeof body.sessionId === "string" && body.sessionId.trim()
      ? body.sessionId
      : "anon";

  const nimbleKey = process.env.NIMBLE_API_KEY;
  if (!nimbleKey) {
    return json({ error: "Nimble API key is missing on the server." }, 500);
  }
  const llmClient = getLLMClient();
  if (!llmClient) {
    return json({ error: "OpenAI API key is missing on the server." }, 500);
  }

  const nimble = new Nimble({ apiKey: nimbleKey });
  const agentRunId = runId();
  const pendingEvents: HomeSwipeEvent[] = [
    buildEvent({
      event_type: "agent_run_started",
      session_id: sessionId,
      agent_run_id: agentRunId,
      source: "web",
      metadata: JSON.stringify({ query }),
    }),
  ];

  let searchResponse;
  try {
    searchResponse = await nimble.search({
      query,
      country: "US",
      max_results: MAX_RESULTS,
      search_depth: "lite",
    });
  } catch (err) {
    console.error("[search-web] Nimble search failed:", err);
    return json(
      { error: "Web search failed. Fallback listings stayed available." },
      502,
    );
  }

  const rawResults = Array.isArray(searchResponse.results)
    ? searchResponse.results
    : [];
  const sourcesFound = rawResults.length;
  const warnings: string[] = [];

  pendingEvents.push(
    buildEvent({
      event_type: "web_sources_found",
      session_id: sessionId,
      agent_run_id: agentRunId,
      source: "web",
      // Store the source count in the `score` field so analytics can SUM()
      // it. There's no dedicated count column.
      score: sourcesFound,
      metadata: JSON.stringify({ query, sourcesFound }),
    }),
  );

  // Filter to results that plausibly describe a rental listing.
  const candidates = rawResults.filter((r) =>
    looksLikeListing({
      title: r.title ?? "",
      description: r.description ?? "",
      content: r.content ?? "",
    }),
  );
  if (candidates.length < rawResults.length) {
    warnings.push(
      `Skipped ${rawResults.length - candidates.length} non-listing result${
        rawResults.length - candidates.length === 1 ? "" : "s"
      }.`,
    );
  }

  if (candidates.length === 0) {
    return json({
      runId: agentRunId,
      query,
      sourcesFound,
      listings: [],
      warnings: [
        ...warnings,
        sourcesFound === 0
          ? "Nimble returned no results for this query."
          : "No apartment-like results in this search.",
      ],
    });
  }

  // Step 1: pull full page content for each candidate via Nimble Extract,
  // in parallel. Extract failures are non-fatal — we fall back to snippet-only.
  const enriched = await Promise.all(
    candidates.map(async (result) => {
      let pageContent = result.content ?? "";
      if (!pageContent && result.url) {
        try {
          const extractResp = await nimble.extract({
            url: result.url,
            render: true,
          });
          const data = extractResp?.data ?? {};
          pageContent =
            (typeof data.markdown === "string" && data.markdown) ||
            (typeof data.html === "string" && data.html) ||
            "";
        } catch (err) {
          console.warn(
            `[search-web] Extract failed for ${result.url}:`,
            (err as Error).message,
          );
          warnings.push(
            `Couldn't enrich ${result.title || result.url}; using snippet only.`,
          );
        }
      }
      return { result, pageContent };
    }),
  );

  // Step 2: run OpenAI extractions in parallel on whatever content we have.
  const extractionResults = await Promise.all(
    enriched.map(async ({ result, pageContent }) => {
      try {
        const extracted = await extractListingFromText(
          llmClient,
          buildSourcePrompt({
            title: result.title ?? "",
            url: result.url ?? "",
            description: result.description ?? "",
            content: pageContent,
          }),
          {
            sourceUrl: result.url,
            sourceTitle: result.title,
            sourceSnippet: result.description,
            agentRunId,
          },
        );
        return { result, extracted };
      } catch (err) {
        console.error("[search-web] extraction crashed:", err);
        return {
          result,
          extracted: {
            ok: false,
            status: 500,
            error: "Extraction crashed.",
          } as const,
        };
      }
    }),
  );

  const listings: Listing[] = [];
  for (const { result, extracted } of extractionResults) {
    if (extracted.ok) {
      const listing = extracted.listing;
      listings.push(listing);
      pendingEvents.push(
        buildEvent({
          event_type: "listing_extracted",
          session_id: sessionId,
          agent_run_id: agentRunId,
          listing_id: listing.id,
          listing_title: listing.title,
          source: "web",
          source_url: listing.sourceUrl ?? result.url ?? null,
          neighborhood: listing.neighborhood,
          rent: listing.rent,
          commute_minutes: listing.commute.minutes,
          red_flags: listing.redFlags,
          amenities: listing.amenities,
        }),
      );
    } else {
      warnings.push(
        `Skipped ${result.title || result.url || "result"}: ${extracted.error}`,
      );
    }
  }

  // Fire-and-forget the batch insert. Errors are swallowed in logEvents.
  // We DO await it so the dev console surfaces failures, but logging never
  // affects the response payload.
  await logEvents(pendingEvents);

  return json({
    runId: agentRunId,
    query,
    sourcesFound,
    listings,
    warnings,
  });
}
