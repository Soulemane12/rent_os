"use client";

export type AgentEvent = {
  id: string;
  kind: "info" | "success" | "error";
  message: string;
  at: number;
};

function dotColor(kind: AgentEvent["kind"]) {
  switch (kind) {
    case "success":
      return "bg-emerald-500";
    case "error":
      return "bg-rose-500";
    default:
      return "bg-amber-400 animate-pulse";
  }
}

export function AgentLog({ events }: { events: AgentEvent[] }) {
  const recent = events.slice(0, 3);
  return (
    <div className="rounded-2xl border border-emerald-200/60 bg-emerald-50/60 px-4 py-2.5 shadow-sm backdrop-blur dark:border-emerald-900/40 dark:bg-emerald-950/30">
      <div className="mb-1 flex items-center justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-300">
          Agent log
        </p>
        <p className="text-[10px] text-emerald-700/70 dark:text-emerald-300/60">
          live
        </p>
      </div>
      {recent.length === 0 ? (
        <p className="text-xs text-emerald-800/70 dark:text-emerald-200/60">
          Idle — paste a listing below to see the agent extract it.
        </p>
      ) : (
        <ul className="space-y-1">
          {recent.map((e, i) => (
            <li
              key={e.id}
              className={`flex items-center gap-2 text-xs text-emerald-900 dark:text-emerald-100 ${
                i === 0 ? "opacity-100" : i === 1 ? "opacity-70" : "opacity-40"
              }`}
            >
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotColor(e.kind)}`} />
              <span className="truncate">{e.message}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
