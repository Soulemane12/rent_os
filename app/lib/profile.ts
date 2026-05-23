export type UserProfile = {
  label: string;
  budget: number;
  maxCommuteMinutes: number;
};

export const activeProfile: UserProfile = {
  label: "Student · NYC · ≤$2,500 · ≤45 min commute",
  budget: 2500,
  maxCommuteMinutes: 45,
};
