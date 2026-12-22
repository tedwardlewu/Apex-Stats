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
    name: "Abu Dhabi Grand Prix",
    country: "Abu Dhabi, United Arab Emirates",
    circuit: "Yas Marina Circuit",
    date: "2026-12-06",
    startTime: "13:00",
    bannerImage: "/Race Backgrounds/Abu Dhabi.jpg",
    bannerImagePosition: "center",
    bannerImageSize: "cover",
    summary: "Baku swings between long straight-line efficiency and messy low-speed traction zones, so clean braking and confidence through the castle section usually decide whether a quick car can actually convert.",
    modelFocus: "Current top-speed efficiency, braking stability, and restart execution carry slightly more weight than raw average race pace for this street circuit.",
    teamBiases: {
      Mercedes: 1.05,
      Ferrari: 1.06,
      McLaren: 1.03,
      "Red Bull Racing": 1.05,
      "Haas F1 Team": 0.96,
      "Racing Bulls": 0.98,
      Alpine: 0.96,
      Audi: 0.99,
      Williams: 0.97,
      Cadillac: 0.93,
      "Aston Martin": 0.95,
    },
  },
});