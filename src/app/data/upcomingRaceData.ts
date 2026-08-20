import { upcomingRaceContextSchema, type UpcomingRaceContext } from "./schemas";
import { z } from "zod";

export type { UpcomingRaceContext } from "./schemas";

export const upcomingRaceBySeason: Record<string, UpcomingRaceContext> = z.record(z.string(), upcomingRaceContextSchema).parse({
  "2025": {
    season: "2025",
    name: "Abu Dhabi Grand Prix",
    country: "Abu Dhabi, United Arab Emirates",
    circuit: "Yas Marina Circuit",
    date: "2025-12-07",
    bannerImage: "/Race Backgrounds/Abu Dhabi.jpg",
    bannerImagePosition: "center 60%",
    summary: "A smooth traction-heavy finale where clean exits and strong qualifying pace usually decide the front of the field.",
    modelFocus: "Current points pace, team efficiency, and recent consistency are weighted slightly above outright championship pedigree.",
    teamBiases: {
      McLaren: 1.06,
      Mercedes: 1.03,
      "Red Bull Racing": 1.02,
      Ferrari: 1.01,
      Williams: 0.99,
      "Racing Bulls": 0.97,
      "Aston Martin": 0.96,
      "Haas F1 Team": 0.95,
      Sauber: 0.94,
      Alpine: 0.93,
    },
  },
  "2026": {
    season: "2026",
    name: "Dutch Grand Prix",
    country: "Zandvoort, Netherlands",
    circuit: "Circuit Zandvoort",
    date: "2026-08-23",
    bannerImage: "/Race Backgrounds/Dutch-Zandvoort-2026.png",
    bannerImagePosition: "center 30%",
    summary: "A narrow seaside ribbon with heavy banking and little margin for error, where commitment through the fast arcs matters as much as raw pace.",
    modelFocus: "Current front-end confidence, qualifying sharpness, and sustained medium-speed balance are weighted above simple straight-line efficiency.",
    teamBiases: {
      Mercedes: 1.06,
      Ferrari: 1.04,
      McLaren: 1.05,
      "Red Bull Racing": 1.04,
      "Haas F1 Team": 0.97,
      "Racing Bulls": 0.99,
      Alpine: 0.98,
      Audi: 0.95,
      Williams: 0.96,
      Cadillac: 0.92,
      "Aston Martin": 0.93,
    },
  },
});