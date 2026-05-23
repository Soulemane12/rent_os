// Deterministic NYC neighborhood -> typical subway commute estimates.
// Used as a fallback when a listing source doesn't mention commute info.
// These are public-knowledge train-time approximations, not promises.

type CommuteEstimate = {
  minutes: number;
  destination: string;
};

const NEIGHBORHOOD_COMMUTES: Record<string, CommuteEstimate> = {
  // Manhattan
  "Upper East Side": { minutes: 24, destination: "Midtown East" },
  "Upper West Side": { minutes: 28, destination: "Times Square" },
  "Harlem": { minutes: 35, destination: "Midtown" },
  "East Harlem": { minutes: 33, destination: "Midtown East" },
  "West Harlem": { minutes: 41, destination: "Midtown East" },
  "Washington Heights": { minutes: 44, destination: "Midtown West" },
  "Inwood": { minutes: 48, destination: "Midtown West" },
  "Murray Hill": { minutes: 14, destination: "Grand Central" },
  "Midtown": { minutes: 8, destination: "Times Square" },
  "Hell's Kitchen": { minutes: 10, destination: "Times Square" },
  "Chelsea": { minutes: 12, destination: "Times Square" },
  "West Village": { minutes: 16, destination: "Times Square" },
  "East Village": { minutes: 18, destination: "Union Square" },
  "Lower East Side": { minutes: 18, destination: "Union Square" },
  "SoHo": { minutes: 15, destination: "Financial District" },
  "Tribeca": { minutes: 12, destination: "Financial District" },
  "Financial District": { minutes: 5, destination: "Financial District" },

  // Queens
  "Astoria": { minutes: 35, destination: "Times Square" },
  "Long Island City": { minutes: 18, destination: "Grand Central" },
  "LIC": { minutes: 18, destination: "Grand Central" },
  "Sunnyside": { minutes: 30, destination: "Times Square" },
  "Woodside": { minutes: 32, destination: "Times Square" },
  "Jackson Heights": { minutes: 32, destination: "Times Square" },
  "Forest Hills": { minutes: 35, destination: "Midtown East" },
  "Ridgewood": { minutes: 39, destination: "Times Square" },
  "Flushing": { minutes: 42, destination: "Grand Central" },

  // Brooklyn
  "Williamsburg": { minutes: 28, destination: "Union Square" },
  "Greenpoint": { minutes: 30, destination: "Union Square" },
  "Bushwick": { minutes: 32, destination: "Union Square" },
  "Bedford-Stuyvesant": { minutes: 38, destination: "Union Square" },
  "Bed-Stuy": { minutes: 38, destination: "Union Square" },
  "Crown Heights": { minutes: 36, destination: "SoHo" },
  "Prospect Heights": { minutes: 30, destination: "Financial District" },
  "Park Slope": { minutes: 34, destination: "Financial District" },
  "Fort Greene": { minutes: 28, destination: "Financial District" },
  "Clinton Hill": { minutes: 30, destination: "Financial District" },
  "DUMBO": { minutes: 18, destination: "Financial District" },
  "Brooklyn Heights": { minutes: 22, destination: "Financial District" },
  "Downtown Brooklyn": { minutes: 25, destination: "Financial District" },
  "Sunset Park": { minutes: 42, destination: "SoHo" },
  "Bay Ridge": { minutes: 48, destination: "Financial District" },
  "Flatbush": { minutes: 45, destination: "Midtown" },
  "Prospect Lefferts Gardens": { minutes: 40, destination: "Union Square" },

  // Bronx
  "South Bronx": { minutes: 38, destination: "Midtown East" },
  "Mott Haven": { minutes: 35, destination: "Midtown East" },
  "Riverdale": { minutes: 55, destination: "Midtown West" },
};

export function lookupCommute(neighborhood: string): CommuteEstimate | null {
  if (!neighborhood) return null;
  // Exact match first
  if (NEIGHBORHOOD_COMMUTES[neighborhood]) {
    return NEIGHBORHOOD_COMMUTES[neighborhood];
  }
  // Case-insensitive match
  const target = neighborhood.trim().toLowerCase();
  for (const [key, value] of Object.entries(NEIGHBORHOOD_COMMUTES)) {
    if (key.toLowerCase() === target) return value;
  }
  // Partial match: "Astoria, NY" -> "Astoria"
  for (const [key, value] of Object.entries(NEIGHBORHOOD_COMMUTES)) {
    if (target.includes(key.toLowerCase())) return value;
  }
  return null;
}

