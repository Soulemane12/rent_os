import { logEvents } from "../../lib/clickhouse";
import {
  buildEvent,
  EVENT_TYPE_SET,
  type EventType,
  type HomeSwipeEvent,
  type PartialEvent,
} from "../../lib/events";

export const runtime = "nodejs";

function json(body: unknown, status = 200) {
  return Response.json(body, { status });
}

function coerce(raw: unknown): PartialEvent | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.event_type !== "string" || !EVENT_TYPE_SET.has(r.event_type)) {
    return null;
  }
  const session_id =
    typeof r.session_id === "string" && r.session_id.trim()
      ? r.session_id
      : "anon";
  return {
    event_type: r.event_type as EventType,
    session_id,
    event_id: typeof r.event_id === "string" ? r.event_id : undefined,
    created_at: typeof r.created_at === "string" ? r.created_at : undefined,
    agent_run_id:
      typeof r.agent_run_id === "string" ? r.agent_run_id : undefined,
    listing_id: typeof r.listing_id === "string" ? r.listing_id : undefined,
    listing_title:
      typeof r.listing_title === "string" ? r.listing_title : undefined,
    source: typeof r.source === "string" ? r.source : undefined,
    source_url: typeof r.source_url === "string" ? r.source_url : undefined,
    score:
      typeof r.score === "number" && Number.isFinite(r.score)
        ? Math.round(r.score)
        : undefined,
    neighborhood:
      typeof r.neighborhood === "string" ? r.neighborhood : undefined,
    rent:
      typeof r.rent === "number" && Number.isFinite(r.rent)
        ? Math.round(r.rent)
        : undefined,
    commute_minutes:
      typeof r.commute_minutes === "number" &&
      Number.isFinite(r.commute_minutes)
        ? Math.round(r.commute_minutes)
        : undefined,
    red_flags: Array.isArray(r.red_flags)
      ? r.red_flags.filter((x): x is string => typeof x === "string")
      : undefined,
    amenities: Array.isArray(r.amenities)
      ? r.amenities.filter((x): x is string => typeof x === "string")
      : undefined,
    metadata:
      typeof r.metadata === "string"
        ? r.metadata
        : r.metadata != null
          ? JSON.stringify(r.metadata)
          : undefined,
  };
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "Request body must be JSON." }, 400);
  }

  const incoming = Array.isArray(body) ? body : [body];
  const events: HomeSwipeEvent[] = [];
  for (const raw of incoming) {
    const partial = coerce(raw);
    if (!partial) {
      return json(
        { ok: false, error: "Missing or invalid event_type." },
        400,
      );
    }
    events.push(buildEvent(partial));
  }
  if (events.length === 0) {
    return json({ ok: false, error: "No events provided." }, 400);
  }

  const result = await logEvents(events);
  if (!result.ok) {
    // Return 200 with unavailable flag so fire-and-forget callers don't
    // surface logging failures as user errors.
    return json({ ok: false, unavailable: true, reason: result.reason });
  }
  return json({ ok: true, inserted: events.length });
}
