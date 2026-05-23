import type { Listing } from "./listings";
import { getSessionId } from "./storage";

export type WebSearchSuccess = {
  ok: true;
  runId: string;
  query: string;
  sourcesFound: number;
  listings: Listing[];
  warnings: string[];
};

export type WebSearchFailure = {
  ok: false;
  error: string;
};

export type WebSearchResult = WebSearchSuccess | WebSearchFailure;

export async function searchWeb(query: string): Promise<WebSearchResult> {
  let response: Response;
  try {
    response = await fetch("/api/search-web", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query, sessionId: getSessionId() }),
    });
  } catch {
    return {
      ok: false,
      error: "Web search failed. Fallback listings stayed available.",
    };
  }

  type ServerOk = {
    runId: string;
    query: string;
    sourcesFound: number;
    listings: Listing[];
    warnings: string[];
  };
  type ServerErr = { error: string };

  let body: ServerOk | ServerErr;
  try {
    body = (await response.json()) as ServerOk | ServerErr;
  } catch {
    return {
      ok: false,
      error: "Web search returned an invalid response. Try again.",
    };
  }

  if (!response.ok || "error" in body) {
    return {
      ok: false,
      error:
        "error" in body
          ? body.error
          : "Web search failed. Fallback listings stayed available.",
    };
  }

  return {
    ok: true,
    runId: body.runId,
    query: body.query,
    sourcesFound: body.sourcesFound,
    listings: body.listings,
    warnings: body.warnings ?? [],
  };
}
