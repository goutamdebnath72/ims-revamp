// lib/stat-card-shape.ts: when the number cards at the top of a dashboard are squares and when they are rectangles (my rule, 2026-12-18). One rule for every dashboard, so I never edit it per kind of user.
//   5 cards or more  -> squares (my Admin dashboards: 7 and 5 cards)
//   4 cards or fewer -> rectangles, wider than tall, all with ONE shape: the golden ratio (GOLDEN_RATIO in lib/constants.ts)
// If that shape ever spoils the 4-card dashboards, I give the rule up in this one place.
export const SQUARE_CARDS_FROM = 5;

export type StatCardShape = "square" | "wide";

export const statCardShape = (count: number): StatCardShape => (count >= SQUARE_CARDS_FROM ? "square" : "wide");
