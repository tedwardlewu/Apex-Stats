import { useEffect, useState } from "react";
import * as api from "../services/api";
import { raceBestLapTimes, raceCatalog, raceResultsById } from "../data/raceLapTimes";
import { upcomingRaceBySeason } from "../data/upcomingRaceData";
import { useFilters } from "../contexts/FilterContext";
import { useMemeify } from "../contexts/MemeifyContext";
import { getDriverDisplayName, getDriverImage, getDriverImageStyle } from "../utils/driverImages";
import { getTeamDisplayName } from "../utils/teamImages";

interface DriverStats {
  id: number;
  name: string;
  number: number;
  team: string;
  points: number;
  wins: number;
  podiums: number;
  championships: number;
  image: string;
}

interface TeamStats {
  id: number;
  name: string;
  color: string;
  points: number;
}

interface PredictionRow extends DriverStats {
  probability: number;
  dnfProbability: number;
  score: number;
  teamColor: string;
  reasons: string[];
}

function clamp(value: number, minimum = 0, maximum = 1) {
  return Math.min(maximum, Math.max(minimum, value));
}

function normalise(value: number, maxValue: number) {
  if (maxValue <= 0) {
    return 0;
  }

  return value / maxValue;
}

function roundPercentagesToHundred(values: number[], decimals = 1) {
  if (values.length === 0) {
    return [];
  }

  const factor = 10 ** decimals;
  const targetUnits = 100 * factor;
  const scaled = values.map((value) => Math.max(0, value) * factor);
  const floored = scaled.map((value) => Math.floor(value));
  let unitsToDistribute = targetUnits - floored.reduce((sum, value) => sum + value, 0);

  const fractionalOrder = scaled
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((left, right) => right.fraction - left.fraction);

  let cursor = 0;
  while (unitsToDistribute > 0 && fractionalOrder.length > 0) {
    const targetIndex = fractionalOrder[cursor % fractionalOrder.length].index;
    floored[targetIndex] += 1;
    unitsToDistribute -= 1;
    cursor += 1;
  }

  while (unitsToDistribute < 0) {
    const removableIndex = floored.findIndex((value) => value > 0);
    if (removableIndex === -1) {
      break;
    }

    floored[removableIndex] -= 1;
    unitsToDistribute += 1;
  }

  return floored.map((value) => value / factor);
}

function buildRecentPaceScores(season: string) {
  const latestRace = [...raceCatalog]
    .filter((race) => race.season === season)
    .sort((left, right) => new Date(right.date).getTime() - new Date(left.date).getTime())[0];

  if (!latestRace) {
    return { latestRace: null, paceByDriver: new Map<string, number>() };
  }

  const lapTimes = raceBestLapTimes[latestRace.id] ?? [];

  if (lapTimes.length === 0) {
    return { latestRace, paceByDriver: new Map<string, number>() };
  }

  const quickestLap = Math.min(...lapTimes.map((entry) => entry.bestLap));
  const slowestLap = Math.max(...lapTimes.map((entry) => entry.bestLap));
  const lapRange = slowestLap - quickestLap;
  const paceByDriver = new Map<string, number>();

  lapTimes.forEach((entry) => {
    const paceScore = lapRange === 0 ? 1 : (slowestLap - entry.bestLap) / lapRange;
    paceByDriver.set(entry.driverName, clamp(paceScore));
  });

  return { latestRace, paceByDriver };
}

function buildRacePerformanceScores(season: string) {
  const finishPositionsByDriver = new Map<string, number[]>();
  const startsByDriver = new Map<string, number>();
  const dnfsByDriver = new Map<string, number>();

  raceCatalog
    .filter((race) => race.season === season)
    .forEach((race) => {
      (raceResultsById[race.id] ?? []).forEach((entry) => {
        const finishPosition = Number.parseInt(entry.positionLabel, 10);
        const isDnf = entry.result === "DNF";
        startsByDriver.set(entry.driverName, (startsByDriver.get(entry.driverName) ?? 0) + 1);

        if (Number.isFinite(finishPosition) && !isDnf) {
          const finishes = finishPositionsByDriver.get(entry.driverName) ?? [];
          finishes.push(finishPosition);
          finishPositionsByDriver.set(entry.driverName, finishes);
        } else if (isDnf) {
          dnfsByDriver.set(entry.driverName, (dnfsByDriver.get(entry.driverName) ?? 0) + 1);
        }
      });
    });

  const finishQualityByDriver = new Map<string, number>();
  const reliabilityByDriver = new Map<string, number>();

  startsByDriver.forEach((starts, driverName) => {
    const finishes = finishPositionsByDriver.get(driverName) ?? [];
    const averageFinish = finishes.length === 0
      ? 20
      : finishes.reduce((sum, position) => sum + position, 0) / finishes.length;
    const finishQuality = clamp(1 - (averageFinish - 1) / 19);
    const reliability = clamp(1 - (dnfsByDriver.get(driverName) ?? 0) / Math.max(1, starts));

    finishQualityByDriver.set(driverName, finishQuality);
    reliabilityByDriver.set(driverName, reliability);
  });

  return { finishQualityByDriver, reliabilityByDriver };
}

function buildDnfProbabilities(season: string) {
  const seasonRaces = raceCatalog
    .filter((race) => race.season === season)
    .sort((left, right) => new Date(left.date).getTime() - new Date(right.date).getTime());
  const recentRaceIds = new Set(seasonRaces.slice(-5).map((race) => race.id));
  const seasonStats = new Map<string, { starts: number; dnfs: number }>();
  const recentStats = new Map<string, { starts: number; dnfs: number }>();

  seasonRaces.forEach((race) => {
    (raceResultsById[race.id] ?? []).forEach((entry) => {
      if (entry.result === "DNS") {
        return;
      }

      const stats = seasonStats.get(entry.driverName) ?? { starts: 0, dnfs: 0 };
      stats.starts += 1;
      stats.dnfs += entry.result === "DNF" ? 1 : 0;
      seasonStats.set(entry.driverName, stats);

      if (recentRaceIds.has(race.id)) {
        const recent = recentStats.get(entry.driverName) ?? { starts: 0, dnfs: 0 };
        recent.starts += 1;
        recent.dnfs += entry.result === "DNF" ? 1 : 0;
        recentStats.set(entry.driverName, recent);
      }
    });
  });

  return new Map(Array.from(seasonStats, ([driverName, stats]) => {
    const recent = recentStats.get(driverName) ?? { starts: 0, dnfs: 0 };
    const seasonRate = (stats.dnfs + 1) / (stats.starts + 8);
    const recentRate = (recent.dnfs + 0.5) / (recent.starts + 4);
    const probability = clamp(seasonRate * 0.7 + recentRate * 0.3, 0.02, 0.6);

    return [driverName, probability] as const;
  }));
}

function buildReasons(values: {
  formScore: number;
  teamScore: number;
  paceScore: number;
  winScore: number;
  podiumScore: number;
  experienceScore: number;
  finishQualityScore: number;
  reliabilityScore: number;
}) {
  const reasonPool = [
    { label: "strong season form", value: values.formScore },
    { label: "constructor momentum", value: values.teamScore },
    { label: "recent lap pace", value: values.paceScore },
    { label: "win conversion", value: values.winScore },
    { label: "podium consistency", value: values.podiumScore },
    { label: "championship experience", value: values.experienceScore },
    { label: "strong finishing record", value: values.finishQualityScore },
    { label: "race reliability", value: values.reliabilityScore },
  ];

  return reasonPool
    .sort((left, right) => right.value - left.value)
    .slice(0, 3)
    .filter((reason) => reason.value > 0.2)
    .map((reason) => reason.label);
}

function buildPredictions(drivers: DriverStats[], teams: TeamStats[], season: string) {
  const upcomingRace = upcomingRaceBySeason[season];

  if (!upcomingRace || drivers.length === 0) {
    return { rows: [], upcomingRace, latestRace: null };
  }

  const maxPoints = Math.max(...drivers.map((driver) => driver.points), 0);
  const maxWins = Math.max(...drivers.map((driver) => driver.wins), 0);
  const maxPodiums = Math.max(...drivers.map((driver) => driver.podiums), 0);
  const maxChampionships = Math.max(...drivers.map((driver) => driver.championships), 0);
  const maxTeamPoints = Math.max(...teams.map((team) => team.points), 0);
  const teamPointMap = new Map(teams.map((team) => [team.name, team.points]));
  const teamColorMap = new Map(teams.map((team) => [team.name, team.color]));
  const { latestRace, paceByDriver } = buildRecentPaceScores(season);
  const { finishQualityByDriver, reliabilityByDriver } = buildRacePerformanceScores(season);
  const dnfProbabilityByDriver = buildDnfProbabilities(season);

  const scoredDrivers = drivers.map((driver) => {
    const formScore = normalise(driver.points, maxPoints);
    const winScore = normalise(driver.wins, maxWins);
    const podiumScore = normalise(driver.podiums, maxPodiums);
    const teamScore = normalise(teamPointMap.get(driver.team) ?? 0, maxTeamPoints);
    const experienceScore = normalise(Math.min(driver.championships, 4), Math.min(maxChampionships, 4) || 1);
    const paceScore = paceByDriver.get(driver.name) ?? 0.32;
    const finishQualityScore = finishQualityByDriver.get(driver.name) ?? 0;
    const reliabilityScore = reliabilityByDriver.get(driver.name) ?? 0;
    const trackBias = upcomingRace.teamBiases[driver.team] ?? 1;
    const winnerBoost = latestRace?.winner === driver.name ? 0.06 : 0;
    const fastLapBoost = latestRace?.fastestLap === driver.name ? 0.03 : 0;
    const baseScore = (
      formScore * 0.24 +
      winScore * 0.13 +
      podiumScore * 0.13 +
      teamScore * 0.12 +
      paceScore * 0.1 +
      experienceScore * 0.03 +
      finishQualityScore * 0.17 +
      reliabilityScore * 0.08 +
      winnerBoost +
      fastLapBoost
    ) * trackBias;

    return {
      driver,
      score: baseScore,
      teamColor: teamColorMap.get(driver.team) ?? "#475569",
      reasons: buildReasons({
        formScore,
        teamScore,
        paceScore,
        winScore,
        podiumScore,
        experienceScore,
        finishQualityScore,
        reliabilityScore,
      }),
    };
  });

  const denominator = scoredDrivers.reduce((total, entry) => total + Math.exp(entry.score * 4), 0);
  const rows = scoredDrivers
    .map((entry) => ({
      ...entry.driver,
      score: entry.score,
      teamColor: entry.teamColor,
      reasons: entry.reasons,
      dnfProbability: dnfProbabilityByDriver.get(entry.driver.name) ?? 0.05,
      probability: denominator === 0 ? 0 : (Math.exp(entry.score * 4) / denominator) * 100,
    }))
    .sort((left, right) => right.probability - left.probability);

  const roundedProbabilities = roundPercentagesToHundred(rows.map((row) => row.probability), 1);
  const normalizedRows = rows.map((row, index) => ({
    ...row,
    probability: roundedProbabilities[index] ?? 0,
  }));

  return { rows: normalizedRows, upcomingRace, latestRace };
}

function formatRaceDate(date: string) {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[14px] border border-slate-200/70 bg-white p-5 shadow-sm dark:border-slate-700/70 dark:bg-slate-900/80">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-3 text-xl font-semibold text-slate-900 dark:text-slate-100">{value}</p>
      </div>
    </div>
  );
}

export function NextRacePrediction() {
  const { selectedSeason, selectedTeam, searchQuery } = useFilters();
  const { memeify } = useMemeify();
  const [drivers, setDrivers] = useState<DriverStats[]>([]);
  const [teams, setTeams] = useState<TeamStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function fetchPredictionData() {
      try {
        setLoading(true);

        const [driverResponse, teamResponse] = await Promise.all([
          api.getDrivers({ season: selectedSeason, team: selectedTeam, search: searchQuery }),
          api.getTeams({ season: selectedSeason }),
        ]);

        if (!isMounted) {
          return;
        }

        if (driverResponse.success) {
          setDrivers(driverResponse.data);
        }

        if (teamResponse.success) {
          setTeams(teamResponse.data);
        }
      } catch (error) {
        console.error("Error fetching prediction data:", error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchPredictionData();

    return () => {
      isMounted = false;
    };
  }, [searchQuery, selectedSeason, selectedTeam]);

  const { rows, upcomingRace, latestRace } = buildPredictions(drivers, teams, selectedSeason);
  const favorite = rows[0];
  const challenger = rows[1];
  const sleeper = [...rows]
    .sort((left, right) => (right.score - right.probability / 100) - (left.score - left.probability / 100))[0];

  if (selectedSeason === "2026") {
    return (
      <section className="rounded-[16px] border border-slate-200/70 bg-white/85 p-8 shadow-sm dark:border-slate-700/70 dark:bg-slate-900/70">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">Season Status</p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">The 2026 Season is Complete</h2>
        <p className="mt-3 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
          All scheduled rounds have concluded. Race predictions are no longer applicable; final championship and race records are available for review.
        </p>
      </section>
    );
  }

  if (!upcomingRace) {
    return (
      <section className="rounded-[16px] border border-slate-200/70 bg-white/85 p-8 shadow-sm dark:border-slate-700/70 dark:bg-slate-900/70">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">Predictions</p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">Next race outlook unavailable</h2>
        <p className="mt-3 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
          There is no upcoming race context configured for the selected season yet. Add an entry in the upcoming race dataset to enable the predictor.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="rounded-[16px] border border-slate-200/70 bg-white/85 p-6 shadow-sm backdrop-blur dark:border-slate-700/70 dark:bg-slate-900/70">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">Predictions</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">Next race win probability</h2>
            <p className="mt-2 max-w-3xl text-sm text-slate-600 dark:text-slate-300">
              A weighted form model for the {upcomingRace.name}. It blends season points, wins, podiums, constructor strength, championship experience, and the latest recorded lap pace.
            </p>
          </div>
          <div className="rounded-[14px] border border-slate-200/70 bg-slate-50 px-5 py-4 text-sm text-slate-600 dark:border-slate-700/70 dark:bg-slate-900 dark:text-slate-300">
            <p className="font-semibold text-slate-900 dark:text-slate-100">{upcomingRace.name}</p>
            <p>{upcomingRace.circuit}</p>
            <p>{upcomingRace.country} · {formatRaceDate(upcomingRace.date, upcomingRace.startTime)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <SummaryCard
          label="Favorite"
          value={favorite ? `${favorite.name} · ${favorite.probability.toFixed(1)}%` : "No prediction"}
        />
        <SummaryCard
          label="Closest Challenger"
          value={challenger ? `${challenger.name} · ${challenger.probability.toFixed(1)}%` : "No challenger"}
        />
        <SummaryCard
          label="Best Sleeper Pick"
          value={sleeper ? `${sleeper.name} · ${sleeper.probability.toFixed(1)}%` : "No sleeper"}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.7fr_1fr]">
        <article className="rounded-[16px] border border-slate-200/70 bg-white p-6 shadow-sm dark:border-slate-700/70 dark:bg-slate-900/80">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200/70 pb-4 dark:border-slate-700/70">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Projected race leaderboard</h3>
              {selectedTeam !== "all" || searchQuery ? (
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Percentages are normalized across the currently visible drivers, based on your filters.
                </p>
              ) : null}
            </div>
            <div className="rounded-full bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Weighted form model
            </div>
          </div>

          {loading ? (
            <div className="mt-6 space-y-4">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="h-20 animate-pulse rounded-[12px] bg-slate-100 dark:bg-slate-800" />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <div className="mt-6 rounded-[14px] border border-dashed border-slate-300 bg-slate-50 p-8 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-300">
              No drivers match the current filters.
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {rows.map((row, index) => (
                <div key={row.id} className="rounded-[14px] border border-slate-200/70 bg-slate-50/80 p-4 dark:border-slate-700/70 dark:bg-slate-900/60">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white dark:bg-slate-100 dark:text-slate-900">
                        {index + 1}
                      </div>
                      <div
                        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700"
                        style={{ backgroundColor: row.teamColor }}
                      >
                        <img
                          src={getDriverImage(row.name, row.image, memeify)}
                          alt={getDriverDisplayName(row.name, memeify)}
                          className="h-14 w-14 rounded-full object-cover object-[center_-10%]"
                          style={getDriverImageStyle(row.name, memeify)}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-base font-semibold text-slate-900 dark:text-slate-100">{getDriverDisplayName(row.name, memeify)}</p>
                          <span className="rounded-full bg-slate-900 px-2 py-0.5 text-xs font-medium text-white dark:bg-slate-100 dark:text-slate-900">#{row.number}</span>
                        </div>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{getTeamDisplayName(row.team, memeify)}</p>
                        <p className="mt-2 text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                          {row.reasons.join(" · ") || "balanced profile"}
                        </p>
                      </div>
                    </div>

                    <div className="w-full lg:w-[22rem]">
                      <div className="mb-2 flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Win probability</span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">{row.probability.toFixed(1)}%</span>
                      </div>
                      <div className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${row.probability}%`, backgroundColor: row.teamColor }}
                        />
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>Predicted DNF risk</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">{(row.dnfProbability * 100).toFixed(1)}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        <div className="space-y-6">
          <article className="rounded-[16px] border border-slate-200/70 bg-white p-6 shadow-sm dark:border-slate-700/70 dark:bg-slate-900/80">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Circuit read</h3>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{upcomingRace.summary}</p>
            <p className="mt-4 rounded-[12px] bg-slate-50 p-4 text-sm leading-relaxed text-slate-600 dark:bg-slate-900 dark:text-slate-300">{upcomingRace.modelFocus}</p>
            {latestRace && (
              <div className="mt-4 rounded-[12px] border border-slate-200/70 bg-white p-4 text-sm text-slate-600 dark:border-slate-700/70 dark:bg-slate-800/70 dark:text-slate-300">
                <p className="font-semibold text-slate-900 dark:text-slate-100">Latest data feed</p>
                <p className="mt-2">Using lap pace and result signals from the {latestRace.name}.</p>
              </div>
            )}
          </article>

          <article className="rounded-[16px] border border-slate-200/70 bg-white p-6 shadow-sm dark:border-slate-700/70 dark:bg-slate-900/80">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Model inputs</h3>
            <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <div className="flex items-center justify-between rounded-[10px] bg-slate-50 px-4 py-3 dark:bg-slate-800/70">
                <span>Season points and current form</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">24%</span>
              </div>
              <div className="flex items-center justify-between rounded-[10px] bg-slate-50 px-4 py-3 dark:bg-slate-800/70">
                <span>Wins and podium conversion</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">26%</span>
              </div>
              <div className="flex items-center justify-between rounded-[10px] bg-slate-50 px-4 py-3 dark:bg-slate-800/70">
                <span>Constructor strength</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">12%</span>
              </div>
              <div className="flex items-center justify-between rounded-[10px] bg-slate-50 px-4 py-3 dark:bg-slate-800/70">
                <span>Finishing quality and reliability</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">25%</span>
              </div>
              <div className="flex items-center justify-between rounded-[10px] bg-slate-50 px-4 py-3 dark:bg-slate-800/70">
                <span>Latest lap pace and championship experience</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">13%</span>
              </div>
            </div>

            <div className="mt-5 rounded-[12px] border border-slate-200/80 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700 dark:border-slate-700/70 dark:bg-slate-900 dark:text-slate-300">
              <p className="font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">Formula used</p>

              <div className="mt-3 space-y-4">
                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">Driver score</p>
                  <p className="font-mono text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                    S<sub>i</sub> = (0.24F<sub>i</sub> + 0.13W<sub>i</sub> + 0.13P<sub>i</sub> + 0.12C<sub>i</sub> + 0.10L<sub>i</sub> + 0.03E<sub>i</sub> + 0.17Q<sub>i</sub> + 0.08R<sub>i</sub> + B<sub>win,i</sub> + B<sub>fastlap,i</sub>) x T<sub>i</sub>
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">Win probability</p>
                  <div className="font-mono text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                    <p>
                      Pr(win)<sub>i</sub> =
                    </p>
                    <div className="mt-1 inline-flex flex-col items-center">
                      <span>exp(4S<sub>i</sub>)</span>
                      <span className="w-full border-t border-slate-400 dark:border-slate-500" />
                      <span>sum<sub>j</sub>(exp(4S<sub>j</sub>))</span>
                    </div>
                    <span className="ml-1">x 100</span>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">DNF probability</p>
                  <p className="font-mono text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                    P(DNF)<sub>i</sub> = 0.70 × season DNF rate + 0.30 × recent-five-race DNF rate
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                    Both rates are smoothed with a small prior and DNS entries are excluded, preventing a zero or one-race history from producing an unrealistic prediction.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-2">
                <p><span className="font-semibold text-slate-900 dark:text-slate-100">F<sub>i</sub></span>: points/maxPoints</p>
                <p><span className="font-semibold text-slate-900 dark:text-slate-100">W<sub>i</sub></span>: wins/maxWins</p>
                <p><span className="font-semibold text-slate-900 dark:text-slate-100">P<sub>i</sub></span>: podiums/maxPodiums</p>
                <p><span className="font-semibold text-slate-900 dark:text-slate-100">C<sub>i</sub></span>: teamPoints/maxTeamPoints</p>
                <p><span className="font-semibold text-slate-900 dark:text-slate-100">L<sub>i</sub></span>: lap pace score</p>
                <p><span className="font-semibold text-slate-900 dark:text-slate-100">E<sub>i</sub></span>: min(champs,4)/min(maxChamps,4)</p>
                <p><span className="font-semibold text-slate-900 dark:text-slate-100">Q<sub>i</sub></span>: classified finishing quality</p>
                <p><span className="font-semibold text-slate-900 dark:text-slate-100">R<sub>i</sub></span>: non-DNF race rate</p>
                <p className="sm:col-span-2"><span className="font-semibold text-slate-900 dark:text-slate-100">T<sub>i</sub></span>: track bias multiplier</p>
                </div>

                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">Code form</p>
                  <pre className="overflow-x-auto rounded bg-slate-100 p-3 text-[11px] leading-relaxed text-slate-800 dark:bg-slate-950 dark:text-slate-200">{`score = (
  0.24*form + 0.13*wins + 0.13*podiums + 0.12*team +
  0.10*pace + 0.03*experience + 0.17*finishQuality +
  0.08*reliability + winnerBoost + fastLapBoost
) * trackBias

probability_i = exp(4*score_i) / sum_j(exp(4*score_j)) * 100`}</pre>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}