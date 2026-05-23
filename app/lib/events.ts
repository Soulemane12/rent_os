// Pure types + builder. No server-only imports.
// Safe to import from both server (api routes) and client (components).

export const EVENT_TYPES = [
  "agent_run_started",
  "web_sources_found",
  "listing_extracted",
  "listing_scored",
  "listing_liked",
  "listing_passed",
  "preference_updated",
  "brief_published",
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

export const EVENT_TYPE_SET: ReadonlySet<string> = new Set(EVENT_TYPES);

export type HomeSwipeEvent = {
  event_id: string;
  event_type: EventType;
  // ClickHouse DateTime64(3) format: "YYYY-MM-DD HH:MM:SS.mmm"
  created_at: string;
  session_id: string;
  agent_run_id: string | null;
  listing_id: string | null;
  listing_title: string | null;
  source: string | null;
  source_url: string | null;
  score: number | null;
  neighborhood: string | null;
  rent: number | null;
  commute_minutes: number | null;
  red_flags: string[];
  amenities: string[];
  // JSON string of any extra fields.
  metadata: string;
};

export type PartialEvent = Partial<HomeSwipeEvent> & {
  event_type: EventType;
  session_id: string;
};

function pad(n: number, width = 2): string {
  return n.toString().padStart(width, "0");
}

function nowClickHouseTimestamp(): string {
  const d = new Date();
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.` +
    `${pad(d.getMilliseconds(), 3)}`
  );
}

function randomEventId(): string {
  return `evt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function buildEvent(p: PartialEvent): HomeSwipeEvent {
  return {
    event_id: p.event_id ?? randomEventId(),
    event_type: p.event_type,
    created_at: p.created_at ?? nowClickHouseTimestamp(),
    session_id: p.session_id,
    agent_run_id: p.agent_run_id ?? null,
    listing_id: p.listing_id ?? null,
    listing_title: p.listing_title ?? null,
    source: p.source ?? null,
    source_url: p.source_url ?? null,
    score: p.score ?? null,
    neighborhood: p.neighborhood ?? null,
    rent: p.rent ?? null,
    commute_minutes: p.commute_minutes ?? null,
    red_flags: p.red_flags ?? [],
    amenities: p.amenities ?? [],
    metadata: p.metadata ?? "{}",
  };
}
