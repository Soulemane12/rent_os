// Server-only. Do NOT import this from client components — it pulls in the
// @clickhouse/client SDK which won't work in the browser bundle.

import { createClient, type ClickHouseClient } from "@clickhouse/client";
import type { HomeSwipeEvent } from "./events";

const TABLE = "homeswipe_events";

const CREATE_TABLE_SQL = `CREATE TABLE IF NOT EXISTS ${TABLE} (
  event_id String,
  event_type String,
  created_at DateTime64(3),
  session_id String,
  agent_run_id Nullable(String),
  listing_id Nullable(String),
  listing_title Nullable(String),
  source Nullable(String),
  source_url Nullable(String),
  score Nullable(Int32),
  neighborhood Nullable(String),
  rent Nullable(Int32),
  commute_minutes Nullable(Int32),
  red_flags Array(String),
  amenities Array(String),
  metadata String
)
ENGINE = MergeTree
ORDER BY (created_at, event_type, session_id)`;

let cachedClient: ClickHouseClient | null = null;
let tableEnsured = false;

function hasConfig(): boolean {
  return Boolean(
    process.env.CLICKHOUSE_HOST &&
      process.env.CLICKHOUSE_USERNAME &&
      process.env.CLICKHOUSE_PASSWORD,
  );
}

export function isClickHouseConfigured(): boolean {
  return hasConfig();
}

export function getClickHouseClient(): ClickHouseClient | null {
  if (!hasConfig()) return null;
  if (cachedClient) return cachedClient;
  cachedClient = createClient({
    url: process.env.CLICKHOUSE_HOST!,
    username: process.env.CLICKHOUSE_USERNAME!,
    password: process.env.CLICKHOUSE_PASSWORD!,
    database: process.env.CLICKHOUSE_DATABASE || "default",
  });
  return cachedClient;
}

export async function ensureEventsTable(
  client: ClickHouseClient,
): Promise<void> {
  if (tableEnsured) return;
  await client.command({ query: CREATE_TABLE_SQL });
  tableEnsured = true;
}

export const EVENTS_TABLE = TABLE;

/**
 * Insert a batch of events. Never throws — returns a status struct that
 * routes can choose to surface or silently ignore. Logging failure must
 * never break the user-facing flow.
 */
export async function logEvents(
  events: HomeSwipeEvent[],
): Promise<{ ok: boolean; reason?: "not_configured" | "insert_failed" }> {
  if (events.length === 0) return { ok: true };
  const client = getClickHouseClient();
  if (!client) return { ok: false, reason: "not_configured" };
  try {
    await ensureEventsTable(client);
    await client.insert({
      table: TABLE,
      values: events,
      format: "JSONEachRow",
    });
    return { ok: true };
  } catch (err) {
    console.warn("[clickhouse] insert failed:", (err as Error).message);
    return { ok: false, reason: "insert_failed" };
  }
}
