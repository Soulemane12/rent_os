import type { Listing } from "./listings";
import type { UserProfile } from "./profile";

export type ScoreBreakdown = {
  rent: number;
  commute: number;
  amenities: number;
  lifestyle: number;
  risk: number;
  total: number;
  summary: string;
};

export type ScoredListing = {
  listing: Listing;
  breakdown: ScoreBreakdown;
  source: "seed" | "extracted" | "web";
};

export const SCORE_MAX = {
  rent: 30,
  commute: 25,
  amenities: 20,
  lifestyle: 15,
  risk: 20,
} as const;

function scoreRent(rent: number, budget: number): number {
  const over = rent - budget;
  if (over <= 0) return 30;
  if (over <= 150) return 20;
  if (over <= 300) return 10;
  return 0;
}

function scoreCommute(minutes: number | null, max: number): number {
  if (minutes == null) return 0;
  const over = minutes - max;
  if (over <= 0) return 25;
  if (over <= 10) return 15;
  if (over <= 20) return 8;
  return 0;
}

const AMENITY_POINTS: Array<[RegExp, number]> = [
  [/in-?unit laundry/i, 8],
  [/laundry/i, 6],
  [/subway|near .* train/i, 5],
  [/elevator/i, 3],
  [/natural light/i, 3],
  [/dishwasher/i, 2],
  [/gym/i, 2],
  [/doorman/i, 2],
];

function scoreAmenities(amenities: string[]): number {
  let total = 0;
  const matched = new Set<number>();
  for (const a of amenities) {
    for (let i = 0; i < AMENITY_POINTS.length; i++) {
      if (matched.has(i)) continue;
      const [pattern, pts] = AMENITY_POINTS[i];
      if (pattern.test(a)) {
        total += pts;
        matched.add(i);
        break;
      }
    }
  }
  return Math.min(total, SCORE_MAX.amenities);
}

const LIFESTYLE_POINTS: Record<string, number> = {
  "Student-friendly": 5,
  Quiet: 4,
  "Near restaurants": 3,
  "Good nightlife": 3,
  "Park nearby": 3,
  "Good transit access": 5,
  "Safe-feeling area": 5,
};

function scoreLifestyle(tags: string[]): number {
  const total = tags.reduce((sum, t) => sum + (LIFESTYLE_POINTS[t] ?? 0), 0);
  return Math.min(total, SCORE_MAX.lifestyle);
}

const FLAG_PENALTY: Record<string, number> = {
  "Broker fee unclear": 8,
  "Listed twice with different prices": 12,
  "Stock photos used": 10,
  "Heat not included": 5,
  "No exact address": 8,
  "Very low price for area": 10,
  "Missing square footage": 4,
  "Basement apartment": 8,
};

function scoreRisk(flags: string[]): number {
  const total = flags.reduce((sum, f) => sum + (FLAG_PENALTY[f] ?? 0), 0);
  return -Math.min(total, SCORE_MAX.risk);
}

const FLAG_PHRASE: Record<string, string> = {
  "Broker fee unclear": "the broker fee is unclear",
  "Listed twice with different prices": "it's listed twice with different prices",
  "Stock photos used": "the photos look like stock",
  "Heat not included": "heat isn't included",
  "No exact address": "the address isn't exact",
  "Very low price for area": "the price seems unusually low for the area",
  "Missing square footage": "square footage is missing",
  "Basement apartment": "it's a basement unit",
};

function buildSummary(
  listing: Listing,
  parts: Omit<ScoreBreakdown, "summary" | "total"> & { total: number },
): string {
  const strengths: string[] = [];
  const weaknesses: string[] = [];

  const rentMax = parts.rent === SCORE_MAX.rent;
  const commuteMax = parts.commute === SCORE_MAX.commute;

  if (rentMax && commuteMax) {
    strengths.push("rent and commute are both within target");
  } else {
    if (rentMax) strengths.push("rent is within target");
    if (commuteMax) strengths.push("commute is within target");
  }
  if (parts.amenities >= 12) strengths.push("amenities cover the basics");
  if (parts.lifestyle >= 12) strengths.push("the neighborhood fits the profile");

  if (!rentMax) {
    if (parts.rent >= 20) weaknesses.push("rent is slightly over budget");
    else if (parts.rent >= 10) weaknesses.push("rent is over budget");
    else weaknesses.push("rent is well over budget");
  }
  if (!commuteMax) {
    if (listing.commute.minutes == null) weaknesses.push("commute is unknown");
    else if (parts.commute >= 15) weaknesses.push("commute runs a bit long");
    else if (parts.commute >= 8) weaknesses.push("commute is over target");
    else weaknesses.push("commute is well over target");
  }

  const topFlag = listing.redFlags[0];
  if (topFlag) {
    weaknesses.push(FLAG_PHRASE[topFlag] ?? topFlag.toLowerCase());
  }

  const lead =
    parts.total >= 70 ? "Strong fit" : parts.total >= 50 ? "Mixed fit" : "Weak fit";

  const pos = strengths.slice(0, 2).join(" and ");
  const neg = weaknesses.slice(0, 2).join(" and ");

  if (pos && neg) return `${lead} because ${pos}, but ${neg}.`;
  if (pos) return `${lead}: ${pos}.`;
  if (neg) return `${lead}: ${neg}.`;
  return `${lead} overall.`;
}

export function scoreListing(
  listing: Listing,
  profile: UserProfile,
): ScoreBreakdown {
  const rent = scoreRent(listing.rent, profile.budget);
  const commute = scoreCommute(
    listing.commute.minutes,
    profile.maxCommuteMinutes,
  );
  const amenities = scoreAmenities(listing.amenities);
  const lifestyle = scoreLifestyle(listing.neighborhoodTags);
  const risk = scoreRisk(listing.redFlags);

  const raw = rent + commute + amenities + lifestyle + risk;
  const total = Math.max(0, Math.min(100, raw));

  const summary = buildSummary(listing, {
    rent,
    commute,
    amenities,
    lifestyle,
    risk,
    total,
  });

  return { rent, commute, amenities, lifestyle, risk, total, summary };
}
