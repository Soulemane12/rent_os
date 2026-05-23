# HomeSwipe Agent

HomeSwipe Agent is an autonomous apartment scout for renters. It searches the open web for housing listings, extracts structured apartment facts, scores each listing against a renter profile, learns from swipe decisions, and stores the full agent workflow in ClickHouse.

## Problem

Apartment hunting is messy. Renters waste time reading unclear listings, comparing incomplete details, checking commute tradeoffs, and trying to spot red flags like unclear broker fees, duplicate listings, stock photos, or missing address details.

## Solution

HomeSwipe Agent turns apartment search into an agentic workflow:

1. User enters a housing goal, such as "Astoria studio under 2500 near subway."
2. Nimble searches the open web for relevant listing sources.
3. OpenAI extracts structured listing facts from messy source text.
4. HomeSwipe scores each listing against budget, commute, amenities, lifestyle, and risk.
5. User swipes like/pass.
6. The app learns preferences from those decisions.
7. ClickHouse records agent workflow events for analytics.

## Tech Stack

- Next.js 16 (App Router) + React 19
- TypeScript
- Tailwind CSS v4
- Nimble Web Search + Extract (`@nimble-way/nimble-js`)
- OpenAI structured outputs (`openai`, `gpt-4o-mini`)
- ClickHouse Cloud (`@clickhouse/client`)
- localStorage for browser-side session persistence

## Sponsor Tool Usage

### Nimble

Used as the open-web retrieval layer. HomeSwipe sends a housing query to Nimble Search, then calls Nimble Extract on each returned URL to pull clean page content. The full content is then passed into the OpenAI extraction step. Nimble's role is real-time retrieval from arbitrary listing sites (StreetEasy, Zillow, Apartments.com, Reddit, Facebook groups, etc.) — HomeSwipe doesn't maintain scrapers.

### ClickHouse

Used as the event analytics layer. Every agent action becomes a row in the `homeswipe_events` MergeTree table: agent runs, web sources found, listings extracted, like/pass decisions. The app reads aggregates back via `/api/analytics` and displays them live in the Agent Analytics panel. ClickHouse is not the app database — localStorage owns the swipe state — but it owns the workflow timeline.

## Architecture

```
User query
   ↓
Nimble Search           ← open-web retrieval
   ↓
Nimble Extract          ← full page content per result (parallel)
   ↓
OpenAI structured       ← JSON schema with strict mode + canonical enums
   ↓
Deterministic scoring   ← rent + commute + amenities + lifestyle − risk
   ↓
Swipe UI                ← like / pass / queue / saved homes
   ↓
Learned preferences     ← rule-based insights from like/pass arrays
   ↓
ClickHouse analytics    ← every step logged as a typed event
```

The three layers stay cleanly separated:

| Layer | Lives in | Side effects |
|---|---|---|
| Retrieval / extraction | Server route handlers (`/api/search-web`, `/api/extract-listing`) | Calls Nimble + OpenAI with server-only API keys |
| Scoring | `app/lib/scoring.ts` | Pure function, deterministic, no API calls |
| UI state | `app/components/SwipeDeck.tsx` | localStorage for liked/passed, in-memory for queue |

## Scoring

Each listing is scored out of 100 against the active renter profile (Student · NYC · ≤$2,500 · ≤45 min commute):

| Category | Max | Rule |
|---|---|---|
| Rent fit | 30 | Full if rent ≤ budget, partial up to $300 over, 0 beyond |
| Commute fit | 25 | Full if commute ≤ max, partial up to 20 min over, 0 beyond |
| Amenities fit | 20 | Points for laundry / subway / elevator / etc. (canonical strings) |
| Lifestyle fit | 15 | Points for neighborhood tags (student-friendly / quiet / transit / etc.) |
| Risk penalties | up to −20 | Subtracts for unclear broker fee, stock photos, missing sqft, etc. |

Total is clamped to 0–100. The card shows the breakdown plus a generated sentence explaining the strongest fit and weakest weakness.

## Event Analytics

ClickHouse table `homeswipe_events` (MergeTree, ordered by `created_at, event_type, session_id`) stores:

- `agent_run_started` — user kicks off a web search
- `web_sources_found` — Nimble returns N URLs (count stored in `score` for SUM aggregation)
- `listing_extracted` — OpenAI successfully extracts a Listing
- `listing_liked` — user swipes right
- `listing_passed` — user swipes left

The Agent Analytics panel queries `/api/analytics` and shows:

- Agent runs
- Web sources checked
- Listings extracted
- Saved homes
- Passed homes
- Average saved score
- Top red flag (via `ARRAY JOIN red_flags`)
- Top neighborhood

The panel auto-refreshes after every web search and every swipe decision.

## Resilience

Every external dependency degrades gracefully:

| If this fails | Result |
|---|---|
| Nimble API down or key missing | Web search returns a user-facing error; seed deck still works |
| OpenAI down or key missing | Extraction returns a user-facing error; seed deck still works |
| ClickHouse down or env unset | Analytics panel shows "Analytics unavailable"; everything else works |
| Per-listing extraction failure | Reported as a warning; other listings in the batch still land |

No single sponsor outage breaks the demo.

## Local Setup

```bash
npm install
cp .env.local.example .env.local
# Fill in your keys (see below)
npm run dev
```

Then open http://localhost:3000.

### Required environment variables

```
OPENAI_API_KEY=
NIMBLE_API_KEY=
CLICKHOUSE_HOST=https://<service-id>.<region>.<provider>.clickhouse.cloud:8443
CLICKHOUSE_USERNAME=default
CLICKHOUSE_PASSWORD=
CLICKHOUSE_DATABASE=default
```

None of these may be prefixed with `NEXT_PUBLIC_` — they must stay server-side.

The ClickHouse table is created automatically on first event via `CREATE TABLE IF NOT EXISTS`. No manual migration needed.

## Demo Flow

1. Open http://localhost:3000.
2. Click the green **▶ Run demo flow** button (top-right of the "Find listings from the web" panel). It fills the sample query *"Astoria studio under 2500 near subway"* and immediately runs the search.
3. Watch the Agent log strip stream the run: searching → sources found → extracting → listings added.
4. Web-sourced listing cards appear at the front of the queue with a **Web sourced** pill and a **View source ↗** link to the original URL.
5. Swipe like / pass on a few cards (mouse, or `←` / `→` keys).
6. The **What HomeSwipe learned** panel updates with insights from your decisions.
7. The **Agent analytics from ClickHouse** panel updates in real time as events land.

## File Map

```
app/
├── api/
│   ├── analytics/route.ts        ← GET aggregated metrics from ClickHouse
│   ├── events/route.ts           ← POST one or many events to ClickHouse
│   ├── extract-listing/route.ts  ← OpenAI structured-output extraction
│   └── search-web/route.ts       ← Nimble Search + Extract + OpenAI pipeline
├── components/
│   ├── AgentAnalytics.tsx        ← ClickHouse metrics panel
│   ├── AgentLog.tsx              ← Live agent event strip
│   ├── ExtractListingPanel.tsx   ← Paste-text extraction UI
│   ├── ListingCard.tsx           ← Card with score breakdown + source links
│   ├── PreferencePanel.tsx       ← "What HomeSwipe learned" insights
│   ├── SavedHomes.tsx            ← Shortlist of liked listings
│   ├── SwipeDeck.tsx             ← Owns the swipe queue + decision logic
│   └── WebSearchPanel.tsx        ← "Find listings from the web" + demo button
├── lib/
│   ├── analytics.ts              ← Client wrapper for /api/analytics
│   ├── canonical.ts              ← Canonical strings (amenities/flags/tags)
│   ├── clickhouse.ts             ← Server-only ClickHouse client + logEvents
│   ├── commute-lookup.ts         ← Deterministic NYC neighborhood commute
│   ├── events.ts                 ← Event types + buildEvent helper
│   ├── events-client.ts          ← Fire-and-forget client event logger
│   ├── extract.ts                ← Client wrapper for /api/extract-listing
│   ├── listings.ts               ← Listing type + 10 seed listings
│   ├── openai-extract.ts         ← Server-only OpenAI extraction
│   ├── preferences.ts            ← Deterministic preference analyzer
│   ├── profile.ts                ← Active renter profile
│   ├── scoring.ts                ← Deterministic scoring engine
│   ├── storage.ts                ← localStorage + session id
│   └── web-search.ts             ← Client wrapper for /api/search-web
├── globals.css
├── layout.tsx
└── page.tsx
```

## Why this architecture

The Devpost prompt asks for an agent that does real work on the open web and uses sponsor tools. HomeSwipe meets that bar by keeping three contracts crisp:

1. **The retrieval layer talks to the open web** (Nimble), not to a curated dataset.
2. **The extraction layer is structured** (OpenAI strict-mode JSON schema with canonical enums), so the rest of the pipeline can trust the shape.
3. **The scoring layer is deterministic and explainable** — judges can audit why a listing got 72% by reading the breakdown panel, not by trusting an LLM.

The agent doesn't decide; it surfaces evidence. The user decides by swiping. ClickHouse records the whole conversation so the workflow itself is the product, not just the result.
