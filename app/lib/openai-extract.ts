import OpenAI from "openai";
import {
  CANONICAL_AMENITIES,
  CANONICAL_LIFESTYLE_TAGS,
  CANONICAL_RED_FLAGS,
} from "./canonical";
import { lookupCommute } from "./commute-lookup";
import type { Listing } from "./listings";

const PLACEHOLDER_IMAGE =
  "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1200&q=80";

const MODEL = "gpt-4o-mini";

// Strict-mode JSON Schema: every property must be required, all objects
// must set additionalProperties: false, nullables use type arrays.
const responseSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "title",
    "rent",
    "neighborhood",
    "bedrooms",
    "commuteMinutes",
    "commuteDestination",
    "amenities",
    "redFlags",
    "neighborhoodTags",
    "summary",
  ],
  properties: {
    title: { type: "string" },
    rent: { type: "integer" },
    neighborhood: { type: "string" },
    bedrooms: { type: "string" },
    commuteMinutes: { type: ["integer", "null"] },
    commuteDestination: { type: ["string", "null"] },
    amenities: {
      type: "array",
      items: { type: "string", enum: [...CANONICAL_AMENITIES] },
    },
    redFlags: {
      type: "array",
      items: { type: "string", enum: [...CANONICAL_RED_FLAGS] },
    },
    neighborhoodTags: {
      type: "array",
      items: { type: "string", enum: [...CANONICAL_LIFESTYLE_TAGS] },
    },
    summary: { type: "string" },
  },
} as const;

const SYSTEM_INSTRUCTION = `You extract structured facts from messy apartment listings.

Rules:
- Output JSON only, matching the provided schema.
- Rent must be a number in USD per month (no $, no commas).
- bedrooms is one of: "Studio", "1BR", "2BR", "3BR", or a similar short form.
- commuteMinutes: only set if the text states or clearly implies a commute estimate. Otherwise null.
- commuteDestination: only set if a specific destination is mentioned. Otherwise null.
- amenities: use ONLY the canonical strings from the schema enum. Map messy phrases:
    "laundry in building" / "laundry on floor" / "laundry nearby" -> "Laundry"
    "in-unit washer/dryer" / "washer dryer in unit" -> "In-unit laundry"
    "near N/W/L/1/2/3/etc train" / "close to subway" -> "Subway nearby"
    "lots of light" / "sun-filled" -> "Natural light"
    "heat and hot water included" -> "Heat included"
- redFlags: use ONLY the canonical strings from the schema enum. Map:
    "fee may apply" / "broker fee TBD" / "ask agent about fee" -> "Broker fee unclear"
    "same unit listed elsewhere" -> "Listed twice with different prices"
    "photos are representative" / "similar unit pictured" -> "Stock photos used"
    "tenant pays heat" -> "Heat not included"
    "address available after inquiry" -> "No exact address"
    "priced far below market" -> "Very low price for area"
    no sqft mentioned at all -> "Missing square footage"
    "garden level" / "below grade" / "basement unit" -> "Basement apartment"
  If no risks detected, return an empty array. Never invent risks.
- neighborhoodTags: pick 1-3 from the schema enum that genuinely fit. Be conservative.
- summary: one sentence describing the unit, no scoring or judgment.
- Do NOT include a match score. Scoring happens downstream.
- If the text is search-result style (title + url + body), treat it as a single listing source and extract only the most prominent unit described.`;

export type LLMClient = OpenAI;

export function getLLMClient(): LLMClient | null {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  return new OpenAI({ apiKey });
}

type ExtractedFields = {
  title: string;
  rent: number;
  neighborhood: string;
  bedrooms: string;
  commuteMinutes: number | null;
  commuteDestination: string | null;
  amenities: string[];
  redFlags: string[];
  neighborhoodTags: string[];
  summary: string;
};

export type Provenance = {
  sourceUrl?: string;
  sourceTitle?: string;
  sourceSnippet?: string;
  agentRunId?: string;
};

export type LLMExtractError = {
  ok: false;
  status: number;
  error: string;
};
export type LLMExtractSuccess = { ok: true; listing: Listing };
export type LLMExtractResult = LLMExtractSuccess | LLMExtractError;

function randomId(): string {
  return Math.random().toString(36).slice(2, 8);
}

function filterCanonical<T extends readonly string[]>(
  raw: unknown,
  canonical: T,
): T[number][] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: T[number][] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    if (!(canonical as readonly string[]).includes(item)) continue;
    if (seen.has(item)) continue;
    seen.add(item);
    out.push(item as T[number]);
  }
  return out;
}

export async function extractListingFromText(
  client: LLMClient,
  text: string,
  provenance: Provenance = {},
): Promise<LLMExtractResult> {
  let raw: string | null = null;
  try {
    const completion = await client.chat.completions.create({
      model: MODEL,
      temperature: 0.2,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "listing_extraction",
          strict: true,
          schema: responseSchema as unknown as Record<string, unknown>,
        },
      },
      messages: [
        { role: "system", content: SYSTEM_INSTRUCTION },
        { role: "user", content: text },
      ],
    });
    raw = completion.choices[0]?.message?.content ?? null;
  } catch (err) {
    console.error("[openai-extract] OpenAI call failed:", err);
    return {
      ok: false,
      status: 502,
      error: "Extraction failed. Use fallback listings for demo.",
    };
  }

  if (!raw) {
    return {
      ok: false,
      status: 502,
      error: "OpenAI returned an empty response. Try again.",
    };
  }

  let parsed: ExtractedFields;
  try {
    parsed = JSON.parse(raw) as ExtractedFields;
  } catch {
    return {
      ok: false,
      status: 502,
      error: "OpenAI returned an invalid format. Try again.",
    };
  }

  if (
    typeof parsed.rent !== "number" ||
    !Number.isFinite(parsed.rent) ||
    parsed.rent <= 0
  ) {
    return {
      ok: false,
      status: 422,
      error: "Could not find rent in the listing.",
    };
  }
  if (typeof parsed.neighborhood !== "string" || !parsed.neighborhood.trim()) {
    return {
      ok: false,
      status: 422,
      error: "Could not identify neighborhood.",
    };
  }
  if (typeof parsed.bedrooms !== "string" || !parsed.bedrooms.trim()) {
    return {
      ok: false,
      status: 422,
      error: "Could not identify the bedroom count.",
    };
  }

  const listing: Listing = {
    id: `extracted-${Date.now()}-${randomId()}`,
    title:
      parsed.title?.toString().trim() ||
      `${parsed.neighborhood} ${parsed.bedrooms}`,
    rent: Math.round(parsed.rent),
    neighborhood: parsed.neighborhood.trim(),
    bedrooms: parsed.bedrooms.trim(),
    commute: (() => {
      const minutes =
        typeof parsed.commuteMinutes === "number" &&
        Number.isFinite(parsed.commuteMinutes)
          ? Math.round(parsed.commuteMinutes)
          : null;
      const destination =
        typeof parsed.commuteDestination === "string" &&
        parsed.commuteDestination.trim()
          ? parsed.commuteDestination.trim()
          : null;
      if (minutes != null) return { minutes, destination };
      // Fallback: deterministic NYC neighborhood lookup. When this fires,
      // we use the lookup's destination too because any destination OpenAI
      // produced alongside a null minutes is likely garbage (e.g. "Subway").
      const estimate = lookupCommute(parsed.neighborhood);
      if (estimate) {
        return {
          minutes: estimate.minutes,
          destination: estimate.destination,
        };
      }
      return { minutes: null, destination };
    })(),
    amenities: filterCanonical(parsed.amenities, CANONICAL_AMENITIES),
    neighborhoodTags: filterCanonical(
      parsed.neighborhoodTags,
      CANONICAL_LIFESTYLE_TAGS,
    ),
    redFlags: filterCanonical(parsed.redFlags, CANONICAL_RED_FLAGS),
    imageUrl: PLACEHOLDER_IMAGE,
    sourceUrl: provenance.sourceUrl,
    sourceTitle: provenance.sourceTitle,
    sourceSnippet: provenance.sourceSnippet,
    agentRunId: provenance.agentRunId,
    extractedAt: Date.now(),
  };

  return { ok: true, listing };
}
