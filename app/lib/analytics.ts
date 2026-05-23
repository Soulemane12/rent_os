export type Analytics =
  | {
      unavailable: true;
      reason?: string;
    }
  | {
      unavailable: false;
      agentRuns: number;
      webSourcesChecked: number;
      listingsExtracted: number;
      listingsScored: number;
      savedHomes: number;
      passedHomes: number;
      averageSavedScore: number | null;
      topRedFlag: string | null;
      topNeighborhood: string | null;
    };

export async function fetchAnalytics(): Promise<Analytics> {
  try {
    const r = await fetch("/api/analytics", { cache: "no-store" });
    if (!r.ok) return { unavailable: true, reason: `status ${r.status}` };
    return (await r.json()) as Analytics;
  } catch {
    return { unavailable: true, reason: "network" };
  }
}
