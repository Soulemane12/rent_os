export type Listing = {
  id: string;
  title: string;
  rent: number;
  neighborhood: string;
  bedrooms: string;
  commute: {
    minutes: number | null;
    destination: string | null;
  };
  amenities: string[];
  neighborhoodTags: string[];
  redFlags: string[];
  imageUrl: string;
  sourceUrl?: string;
  sourceTitle?: string;
  sourceSnippet?: string;
  extractedAt?: number;
  agentRunId?: string;
};

export const listings: Listing[] = [
  {
    id: "ast-001",
    title: "Studio near Astoria Blvd",
    rent: 2250,
    neighborhood: "Astoria",
    bedrooms: "Studio",
    commute: { minutes: 38, destination: "Times Square" },
    amenities: ["Laundry nearby", "Elevator", "Natural light"],
    neighborhoodTags: ["Student-friendly", "Near restaurants", "Good transit access"],
    redFlags: ["Broker fee unclear"],
    imageUrl:
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "bsh-002",
    title: "Sunlit 1BR off Bushwick Ave",
    rent: 2400,
    neighborhood: "Bushwick",
    bedrooms: "1BR",
    commute: { minutes: 32, destination: "Union Square" },
    amenities: ["In-unit laundry", "Dishwasher", "Roof access"],
    neighborhoodTags: ["Good nightlife", "Near restaurants", "Good transit access"],
    redFlags: ["Missing square footage"],
    imageUrl:
      "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "har-003",
    title: "Bright 1BR in West Harlem",
    rent: 1950,
    neighborhood: "West Harlem",
    bedrooms: "1BR",
    commute: { minutes: 41, destination: "Midtown East" },
    amenities: ["Hardwood floors", "Pre-war details", "Near 1 train"],
    neighborhoodTags: ["Park nearby", "Good transit access"],
    redFlags: ["Broker fee unclear"],
    imageUrl:
      "https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "lic-004",
    title: "Modern Studio in LIC tower",
    rent: 2750,
    neighborhood: "Long Island City",
    bedrooms: "Studio",
    commute: { minutes: 18, destination: "Grand Central" },
    amenities: ["Gym", "Doorman", "Natural light"],
    neighborhoodTags: ["Good transit access", "Safe-feeling area"],
    redFlags: ["Missing square footage"],
    imageUrl:
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "cro-005",
    title: "Cozy 1BR in Crown Heights",
    rent: 2100,
    neighborhood: "Crown Heights",
    bedrooms: "1BR",
    commute: { minutes: 36, destination: "SoHo" },
    amenities: ["Backyard access", "Renovated kitchen", "Near 2/3 trains"],
    neighborhoodTags: ["Student-friendly", "Near restaurants", "Good transit access"],
    redFlags: ["Missing square footage"],
    imageUrl:
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "wbg-006",
    title: "Loft-style 1BR near Bedford Ave",
    rent: 2950,
    neighborhood: "Williamsburg",
    bedrooms: "1BR",
    commute: { minutes: 28, destination: "Union Square" },
    amenities: ["Exposed brick", "High ceilings", "Bike storage"],
    neighborhoodTags: ["Good nightlife", "Near restaurants", "Good transit access"],
    redFlags: ["Listed twice with different prices"],
    imageUrl:
      "https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "wash-007",
    title: "Quiet Studio in Washington Heights",
    rent: 1750,
    neighborhood: "Washington Heights",
    bedrooms: "Studio",
    commute: { minutes: 44, destination: "Midtown West" },
    amenities: ["Pre-war building", "Park nearby", "Laundry in basement"],
    neighborhoodTags: ["Park nearby", "Quiet", "Safe-feeling area"],
    redFlags: ["Stock photos used"],
    imageUrl:
      "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "psl-008",
    title: "Charming 1BR by Park Slope",
    rent: 2650,
    neighborhood: "Park Slope",
    bedrooms: "1BR",
    commute: { minutes: 34, destination: "Financial District" },
    amenities: ["Quiet street", "Renovated bath", "Near Prospect Park"],
    neighborhoodTags: ["Park nearby", "Quiet", "Safe-feeling area"],
    redFlags: ["Missing square footage"],
    imageUrl:
      "https://images.unsplash.com/photo-1502673530728-f79b4cab31b1?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "ues-009",
    title: "Compact Studio on the UES",
    rent: 2300,
    neighborhood: "Upper East Side",
    bedrooms: "Studio",
    commute: { minutes: 24, destination: "Midtown East" },
    amenities: ["Doorman", "Laundry on floor", "Near Q train"],
    neighborhoodTags: ["Quiet", "Safe-feeling area", "Good transit access"],
    redFlags: ["Stock photos used"],
    imageUrl:
      "https://images.unsplash.com/photo-1560448075-bb485b067938?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "rdg-010",
    title: "Spacious 1BR in Ridgewood",
    rent: 2050,
    neighborhood: "Ridgewood",
    bedrooms: "1BR",
    commute: { minutes: 39, destination: "Times Square" },
    amenities: ["Backyard", "Quiet building", "Near M train"],
    neighborhoodTags: ["Quiet", "Student-friendly", "Good transit access"],
    redFlags: ["Heat not included"],
    imageUrl:
      "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
  },
];
