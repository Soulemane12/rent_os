import type { Listing } from "./listings";

export type ExtractResult =
  | { ok: true; listing: Listing }
  | { ok: false; error: string };

export async function extractListing(text: string): Promise<ExtractResult> {
  let response: Response;
  try {
    response = await fetch("/api/extract-listing", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text }),
    });
  } catch {
    return {
      ok: false,
      error: "Extraction failed. Use fallback listings for demo.",
    };
  }

  let body: { listing?: Listing; error?: string } = {};
  try {
    body = await response.json();
  } catch {
    return { ok: false, error: "OpenAI returned an invalid format. Try again." };
  }

  if (!response.ok || !body.listing) {
    return {
      ok: false,
      error: body.error ?? "Extraction failed. Try again.",
    };
  }

  return { ok: true, listing: body.listing };
}
