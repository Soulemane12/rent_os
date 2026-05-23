import type { Listing } from "./listings";
import type { ScoreBreakdown, ScoredListing } from "./scoring";
import type { UserProfile } from "./profile";

const AMENITY_KEYWORDS: Partial<Record<string, string>> = {
  "Laundry": "laundry",
  "In-unit laundry": "laundry",
  "Subway nearby": "near subway",
  "Pet friendly": "pet friendly",
  "Gym": "gym",
  "Doorman": "doorman",
};

export type RiskAvoidance = "Low" | "Medium" | "High" | null;

export type BreakdownAvg = {
  rent: number;      // avg out of 30
  commute: number;   // avg out of 25
  amenities: number; // avg out of 20
  lifestyle: number; // avg out of 15
  risk: number;      // avg penalty (negative)
};

export type Preferences = {
  topAmenities: string[];
  preferredNeighborhoods: string[];
  avgLikedRent: number | null;
  avgLikedCommute: number | null;
  riskAvoidance: RiskAvoidance;
  insightSentences: string[];
  avgLikedBreakdown: BreakdownAvg | null;
};

function countBy(items: string[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const x of items) m.set(x, (m.get(x) ?? 0) + 1);
  return m;
}

function topN(
  counts: Map<string, number>,
  n: number,
  minCount = 1,
): string[] {
  return [...counts.entries()]
    .filter(([, c]) => c >= minCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k]) => k);
}

export function strengthPhrase(b: ScoreBreakdown): string {
  if (b.rent === 30 && b.commute === 25) return "rent and commute both fit";
  if (b.rent === 30) return "rent fits the budget";
  if (b.commute === 25) return "commute fits the profile";
  if (b.amenities >= 14) return "strong amenity match";
  if (b.lifestyle >= 12) return "neighborhood matches the profile";
  return "balanced match";
}

export function weaknessPhrase(
  b: ScoreBreakdown,
  listing: Listing,
): string {
  const issues: string[] = [];
  if (b.rent === 0) issues.push("weak rent fit");
  else if (b.rent <= 10) issues.push("rent over budget");
  if (b.commute === 0 && listing.commute.minutes != null)
    issues.push("weak commute fit");
  else if (b.commute > 0 && b.commute <= 8) issues.push("long commute");
  if (listing.redFlags.length > 0) issues.push("unclear listing details");
  if (issues.length === 0) issues.push("low overall score");
  return issues.slice(0, 2).join(" and ");
}

export function analyzePreferences(
  liked: ScoredListing[],
  passed: ScoredListing[],
  profile: UserProfile,
): Preferences {
  const amenityCounts = countBy(liked.flatMap((s) => s.listing.amenities));
  const hoodCounts = countBy(liked.map((s) => s.listing.neighborhood));

  const topAmenities = topN(amenityCounts, 3, 2);
  const preferredNeighborhoods = topN(hoodCounts, 2, 2);

  const likedRents = liked.map((s) => s.listing.rent);
  const avgLikedRent = likedRents.length
    ? Math.round(likedRents.reduce((a, b) => a + b, 0) / likedRents.length)
    : null;

  const likedCommutes = liked
    .map((s) => s.listing.commute.minutes)
    .filter((m): m is number => m != null);
  const avgLikedCommute = likedCommutes.length
    ? Math.round(likedCommutes.reduce((a, b) => a + b, 0) / likedCommutes.length)
    : null;

  const passedWithFlags = passed.filter(
    (s) => s.listing.redFlags.length > 0,
  ).length;
  const flagPassRate = passed.length ? passedWithFlags / passed.length : 0;

  const riskAvoidance: RiskAvoidance =
    passed.length < 2
      ? null
      : flagPassRate >= 0.66
        ? "High"
        : flagPassRate >= 0.33
          ? "Medium"
          : "Low";

  const insights: string[] = [];
  const totalSwipes = liked.length + passed.length;

  if (totalSwipes === 0) {
    insights.push("Start swiping to build a preference profile.");
  } else if (liked.length === 1) {
    const one = liked[0];
    const underBudget = one.listing.rent <= profile.budget;
    const minutes = one.listing.commute.minutes;
    const okCommute = minutes != null && minutes <= profile.maxCommuteMinutes;
    if (underBudget && okCommute)
      insights.push(
        "Early signal: your saved home is under budget and commute-friendly.",
      );
    else if (underBudget)
      insights.push("Early signal: your saved home is under budget.");
    else if (okCommute)
      insights.push(
        "Early signal: your saved home has a commute that fits.",
      );
    else
      insights.push(
        "Early signal: you're considering a home that stretches the profile.",
      );
  } else if (liked.length >= 2) {
    const half = Math.ceil(liked.length / 2);

    const laundryCount = liked.filter((s) =>
      s.listing.amenities.some((a) => /laundry/i.test(a)),
    ).length;
    if (laundryCount >= 2 && laundryCount >= half) {
      insights.push("Laundry appears in most saved homes.");
    }

    const subwayCount = liked.filter(
      (s) =>
        s.listing.amenities.some((a) => /subway|near .* train/i.test(a)) ||
        s.listing.neighborhoodTags.includes("Good transit access"),
    ).length;
    if (subwayCount >= 2 && subwayCount >= half) {
      insights.push("Transit access is becoming a strong preference.");
    }

    if (avgLikedCommute != null) {
      if (avgLikedCommute < 30)
        insights.push("You seem to prefer commutes under 30 minutes.");
      else if (avgLikedCommute < 40)
        insights.push("You seem to prefer commutes under 40 minutes.");
    }

    if (preferredNeighborhoods.length === 1) {
      insights.push(
        `${preferredNeighborhoods[0]} is trending in your saved homes.`,
      );
    } else if (preferredNeighborhoods.length >= 2) {
      insights.push(
        `${preferredNeighborhoods[0]} and ${preferredNeighborhoods[1]} are trending in your saved homes.`,
      );
    }
  }

  if (riskAvoidance === "High") {
    insights.push("You are avoiding listings with unclear or risky details.");
  }

  if (
    liked.length >= 2 &&
    avgLikedRent != null &&
    profile.budget - avgLikedRent >= 100
  ) {
    insights.push(
      `Your saved homes average $${profile.budget - avgLikedRent} under your $${profile.budget} budget.`,
    );
  }

  const avgLikedBreakdown: BreakdownAvg | null =
    liked.length > 0
      ? {
          rent: Math.round(
            liked.reduce((s, x) => s + x.breakdown.rent, 0) / liked.length,
          ),
          commute: Math.round(
            liked.reduce((s, x) => s + x.breakdown.commute, 0) / liked.length,
          ),
          amenities: Math.round(
            liked.reduce((s, x) => s + x.breakdown.amenities, 0) / liked.length,
          ),
          lifestyle: Math.round(
            liked.reduce((s, x) => s + x.breakdown.lifestyle, 0) / liked.length,
          ),
          risk: Math.round(
            liked.reduce((s, x) => s + x.breakdown.risk, 0) / liked.length,
          ),
        }
      : null;

  return {
    topAmenities,
    preferredNeighborhoods,
    avgLikedRent,
    avgLikedCommute,
    riskAvoidance,
    insightSentences: insights.slice(0, 4),
    avgLikedBreakdown,
  };
}

export function buildAutoQuery(
  preferences: Preferences,
  profile: UserProfile,
  liked: ScoredListing[],
  retryAttempt = 0,
): string | null {
  if (liked.length < 2) return null;

  const bedroomCounts = new Map<string, number>();
  for (const s of liked) {
    const b = s.listing.bedrooms;
    bedroomCounts.set(b, (bedroomCounts.get(b) ?? 0) + 1);
  }
  const bedroomMode =
    [...bedroomCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ??
    "apartment";

  // Broadest fallback on retry 2+: just city + bedroom + budget
  if (retryAttempt >= 2) {
    return `NYC ${bedroomMode} under ${profile.budget} rental`.slice(0, 120);
  }

  const avg = preferences.avgLikedBreakdown;
  const location = preferences.preferredNeighborhoods[0] ?? "NYC";

  const rentBuffer = avg && avg.rent >= 27 ? 50 : 150;
  const rentCap =
    preferences.avgLikedRent != null
      ? Math.min(Math.round(preferences.avgLikedRent + rentBuffer), profile.budget)
      : profile.budget;

  // Retry 1: drop amenity/commute terms — broader query
  const amenityTerms =
    retryAttempt === 0
      ? preferences.topAmenities
          .map((a) => AMENITY_KEYWORDS[a])
          .filter(Boolean)
          .slice(0, 2)
          .join(" ")
      : "";

  const commuteTerm =
    retryAttempt === 0 &&
    avg &&
    avg.commute >= 20 &&
    !amenityTerms.includes("near subway")
      ? "near subway"
      : "";

  const query = [location, bedroomMode, `under ${rentCap}`, amenityTerms, commuteTerm, "rental"]
    .filter(Boolean)
    .join(" ")
    .trim()
    .slice(0, 120);

  return query;
}
