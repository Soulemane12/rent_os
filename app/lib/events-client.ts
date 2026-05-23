// Client-only helper: fire-and-forget POST to /api/events.
// Never throws. Never blocks. Always swallows network errors.

import type { PartialEvent } from "./events";
import { getSessionId } from "./storage";

export function logEventClient(
  event: Omit<PartialEvent, "session_id"> & { session_id?: string },
): void {
  const session_id = event.session_id ?? getSessionId();
  // Don't await — fire-and-forget.
  fetch("/api/events", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...event, session_id }),
    keepalive: true,
  }).catch(() => {
    // Silent. Logging failures must never affect the UI.
  });
}
