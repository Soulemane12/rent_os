export const CANONICAL_AMENITIES = [
  "Laundry",
  "In-unit laundry",
  "Subway nearby",
  "Elevator",
  "Natural light",
  "Dishwasher",
  "Gym",
  "Doorman",
  "Heat included",
  "Pet friendly",
] as const;

export const CANONICAL_RED_FLAGS = [
  "Broker fee unclear",
  "Listed twice with different prices",
  "Stock photos used",
  "Heat not included",
  "No exact address",
  "Very low price for area",
  "Missing square footage",
  "Basement apartment",
] as const;

export const CANONICAL_LIFESTYLE_TAGS = [
  "Student-friendly",
  "Quiet",
  "Near restaurants",
  "Good nightlife",
  "Park nearby",
  "Good transit access",
  "Safe-feeling area",
] as const;

export type CanonicalAmenity = (typeof CANONICAL_AMENITIES)[number];
export type CanonicalRedFlag = (typeof CANONICAL_RED_FLAGS)[number];
export type CanonicalLifestyleTag = (typeof CANONICAL_LIFESTYLE_TAGS)[number];
