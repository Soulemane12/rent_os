import {
  ensureEventsTable,
  EVENTS_TABLE,
  getClickHouseClient,
} from "../../lib/clickhouse";

export const runtime = "nodejs";

function json(body: unknown, status = 200) {
  return Response.json(body, { status });
}

type CountRow = { event_type: string; c: string };
type AvgRow = { avg_score: number | null };
type TopRow = { value: string; c: string };

export async function GET() {
  const client = getClickHouseClient();
  if (!client) {
    return json({ unavailable: true, reason: "not_configured" });
  }

  try {
    await ensureEventsTable(client);

    const [countsRs, avgRs, topFlagRs, topHoodRs, sourcesRs] =
      await Promise.all([
        client.query({
          query: `SELECT event_type, count() AS c FROM ${EVENTS_TABLE} GROUP BY event_type`,
          format: "JSONEachRow",
        }),
        client.query({
          query: `SELECT avg(score) AS avg_score FROM ${EVENTS_TABLE} WHERE event_type = 'listing_liked' AND score IS NOT NULL`,
          format: "JSONEachRow",
        }),
        client.query({
          query: `SELECT flag AS value, count() AS c FROM ${EVENTS_TABLE} ARRAY JOIN red_flags AS flag WHERE flag != '' GROUP BY flag ORDER BY c DESC LIMIT 1`,
          format: "JSONEachRow",
        }),
        client.query({
          query: `SELECT neighborhood AS value, count() AS c FROM ${EVENTS_TABLE} WHERE neighborhood IS NOT NULL AND event_type = 'listing_liked' GROUP BY neighborhood ORDER BY c DESC LIMIT 1`,
          format: "JSONEachRow",
        }),
        client.query({
          // web_sources_found events store the source count in the `score` field.
          query: `SELECT sum(score) AS total FROM ${EVENTS_TABLE} WHERE event_type = 'web_sources_found' AND score IS NOT NULL`,
          format: "JSONEachRow",
        }),
      ]);

    const counts = (await countsRs.json<CountRow>()) ?? [];
    const avg = (await avgRs.json<AvgRow>()) ?? [];
    const topFlag = (await topFlagRs.json<TopRow>()) ?? [];
    const topHood = (await topHoodRs.json<TopRow>()) ?? [];
    const sources = (await sourcesRs.json<{ total: number | null }>()) ?? [];

    const byType: Record<string, number> = {};
    for (const r of counts) byType[r.event_type] = Number(r.c);

    const avgScore = avg[0]?.avg_score;
    return json({
      unavailable: false,
      agentRuns: byType.agent_run_started ?? 0,
      webSourcesChecked: Number(sources[0]?.total ?? 0),
      listingsExtracted: byType.listing_extracted ?? 0,
      listingsScored: byType.listing_scored ?? 0,
      savedHomes: byType.listing_liked ?? 0,
      passedHomes: byType.listing_passed ?? 0,
      averageSavedScore:
        avgScore != null && Number.isFinite(Number(avgScore))
          ? Math.round(Number(avgScore))
          : null,
      topRedFlag: topFlag[0]?.value ?? null,
      topNeighborhood: topHood[0]?.value ?? null,
    });
  } catch (err) {
    console.warn("[analytics] query failed:", (err as Error).message);
    return json({ unavailable: true, reason: "query_failed" });
  }
}
