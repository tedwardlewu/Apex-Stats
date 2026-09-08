import { useMemo, useState, useEffect } from "react";
import { XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";
import * as api from "../services/api";
import { useFilters } from "../contexts/FilterContext";
import { useMemeify } from "../contexts/MemeifyContext";
import { getTeamDisplayName } from "../utils/teamImages";

interface TeamStat {
  name: string;
  color: string;
  points: number;
}

type TeamSeries = {
  name: string;
  color: string;
  key: string;
};

type CompletedRace = {
  id: number;
  name: string;
  country: string;
  round: number;
  results: Array<{
    team: string;
    points: number;
  }>;
};

const teamAliases: Record<string, string[]> = {
  RB: ["RB", "Racing Bulls"],
  Haas: ["Haas", "Haas F1 Team"],
  Sauber: ["Sauber", "Kick Sauber", "Audi"],
  Audi: ["Audi", "Kick Sauber", "Sauber"],
  "Kick Sauber": ["Kick Sauber", "Audi", "Sauber"],
};

function keyFromTeamName(teamName: string) {
  return `team_${teamName.toLowerCase().replace(/[^a-z0-9]/g, "_")}`;
}

function buildTeamSeries(
  teams: TeamStat[],
  selectedTeam: string,
): TeamSeries[] {
  if (teams.length === 0) {
    return [];
  }

  const visibleTeamNames =
    selectedTeam === "all"
      ? [...teams]
          .sort((a, b) => b.points - a.points)
          .slice(0, 5)
          .map((team) => team.name)
      : (teamAliases[selectedTeam] ?? [selectedTeam]);

  return visibleTeamNames
    .map((teamName) => {
      const aliases = teamAliases[teamName] ?? [teamName];
      const resolvedName =
        teams.find((team) => aliases.includes(team.name))?.name ??
        teamName;
      const resolvedColor =
        teams.find((team) => aliases.includes(team.name))?.color ??
        "#334155";

      return {
        name: resolvedName,
        color: resolvedColor,
        key: keyFromTeamName(resolvedName),
      };
    })
    .filter((series, index, arr) => arr.findIndex((item) => item.name === series.name) === index);
}

function buildRaceLabel(race: CompletedRace) {
  const shortName = race.name.replace(" Grand Prix", "").replace(" GP", "");
  return `R${race.round} ${shortName}`;
}

function buildRaceRows(races: CompletedRace[], teamSeries: TeamSeries[]) {
  return races.map((race) => {
    const racePointsBySeries = new Map<string, number>();

    race.results.forEach((entry) => {
      const matchedSeries = teamSeries.find((series) => {
        const aliases = teamAliases[series.name] ?? [series.name];
        return aliases.includes(entry.team);
      });

      if (!matchedSeries) {
        return;
      }

      const currentRacePoints = racePointsBySeries.get(matchedSeries.key) ?? 0;
      racePointsBySeries.set(matchedSeries.key, currentRacePoints + entry.points);
    });

    const row: Record<string, string | number> = {
      raceName: race.name,
      raceCountry: race.country,
      raceLabel: buildRaceLabel(race),
      round: race.round,
    };

    teamSeries.forEach((series) => {
      row[series.key] = racePointsBySeries.get(series.key) ?? 0;
    });

    return row;
  });
}

export function TeamPerformanceChart() {
  const { selectedSeason } = useFilters();
  const { memeify } = useMemeify();
  const [teams, setTeams] = useState<TeamStat[]>([]);
  const [completedRaces, setCompletedRaces] = useState<CompletedRace[]>([]);
  const [selectedTeamName, setSelectedTeamName] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(() => document.documentElement.classList.contains("dark"));

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDarkMode(document.documentElement.classList.contains("dark"));
    });

    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    async function fetchTeamPerformance() {
      try {
        setLoading(true);
        const [teamsResponse, racesResponse] = await Promise.all([
          api.getTeams({ season: selectedSeason }),
          api.getRaces({ season: selectedSeason }),
        ]);

        if (!teamsResponse.success || !racesResponse.success) {
          setTeams([]);
          setCompletedRaces([]);
          return;
        }

        const seasonRaces = racesResponse.data;
        const raceResultsResponses = await Promise.all(
          seasonRaces.map((race) => api.getRaceResults({ season: selectedSeason, raceId: race.id })),
        );

        const racesWithResults = seasonRaces
          .map((race, index) => ({
            id: race.id,
            name: race.name,
            country: race.country,
            round: index + 1,
            results: raceResultsResponses[index].success ? raceResultsResponses[index].data.results : [],
          }))
          .filter((race) => race.results.length > 0);

        setTeams(teamsResponse.data as TeamStat[]);
        setCompletedRaces(racesWithResults);
      } catch (error) {
        console.error("Error fetching team performance from SQL database:", error);
        setTeams([]);
        setCompletedRaces([]);
      } finally {
        setLoading(false);
      }
    }

    fetchTeamPerformance();
  }, [selectedSeason]);

  useEffect(() => {
    if (teams.length === 0) {
      setSelectedTeamName("");
      return;
    }

    setSelectedTeamName((current) => {
      if (current && teams.some((team) => team.name === current)) {
        return current;
      }

      return [...teams].sort((a, b) => b.points - a.points)[0]?.name ?? teams[0]?.name ?? "";
    });
  }, [teams]);

  const teamSeries = useMemo(() => buildTeamSeries(teams, selectedTeamName), [teams, selectedTeamName]);
  const teamPerformanceData = useMemo(() => buildRaceRows(completedRaces, teamSeries), [completedRaces, teamSeries]);
  const yAxisTicks = useMemo(() => Array.from({ length: 9 }, (_, index) => index * 5), []);
  const axisTickColor = isDarkMode ? "#cbd5e1" : "#475569";
  const gridStroke = isDarkMode ? "#334155" : "#e2e8f0";
  const tooltipStyle = useMemo(
    () => ({
      backgroundColor: isDarkMode ? "#0f172a" : "#ffffff",
      borderColor: isDarkMode ? "#334155" : "#cbd5e1",
      color: isDarkMode ? "#e2e8f0" : "#0f172a",
    }),
    [isDarkMode],
  );

  if (loading) {
    return (
      <div className="rounded-[16px] border border-slate-200/70 bg-white p-6 shadow-sm dark:border-slate-700/70 dark:bg-slate-900/80">
        <p className="text-center text-gray-600 dark:text-slate-300">Loading team race-by-race performance...</p>
      </div>
    );
  }

  return (
    <div className="rounded-[16px] border border-slate-200/70 bg-white shadow-sm dark:border-slate-700/70 dark:bg-slate-900/80">
      <div className="border-b border-slate-200/70 p-6 dark:border-slate-700/70">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Team Performance Trends</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-slate-300">
              Points scored at each completed Grand Prix in {selectedSeason}
              {selectedTeamName ? ` for ${getTeamDisplayName(selectedTeamName, memeify)}` : ""}
            </p>
          </div>
          <div className="flex flex-col gap-2 lg:min-w-[240px]">
            <label htmlFor="team-performance-select" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Team
            </label>
            <select
              id="team-performance-select"
              value={selectedTeamName}
              onChange={(event) => setSelectedTeamName(event.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm transition focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400 dark:focus:ring-slate-800"
            >
              {teams
                .slice()
                .sort((left, right) => left.name.localeCompare(right.name))
                .map((team) => (
                  <option key={team.name} value={team.name}>
                    {getTeamDisplayName(team.name, memeify)}
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>
      <div className="p-6">
        {teamPerformanceData.length === 0 || teamSeries.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-slate-400">No race-by-race team data is available for the current filters.</p>
        ) : (
          <div>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.16em] text-gray-500 dark:text-slate-400">Team Points Per Grand Prix</h3>
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={teamPerformanceData} margin={{ top: 12, right: 24, left: 0, bottom: 18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="raceLabel" tick={{ fill: axisTickColor, fontSize: 11 }} interval={0} angle={-22} textAnchor="end" height={72} />
                <YAxis
                  domain={[0, 43]}
                  ticks={yAxisTicks}
                  interval={0}
                  tick={{ fill: axisTickColor, fontSize: 12 }}
                  label={{ value: "Points Scored", angle: -90, position: "insideLeft", style: { fill: axisTickColor } }}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  labelFormatter={(_value, payload) => {
                    const row = payload?.[0]?.payload as { raceName?: string; raceCountry?: string; round?: number } | undefined;
                    if (!row) {
                      return "Race";
                    }

                    return `${row.round ? `Round ${row.round} · ` : ""}${row.raceName ?? ""}${row.raceCountry ? ` (${row.raceCountry})` : ""}`;
                  }}
                  formatter={(value: number, name: string) => [`${value} pts`, name]}
                />
                <Legend wrapperStyle={{ color: axisTickColor }} />
                {teamSeries.map((series) => (
                  <Line
                    key={series.key}
                    type="monotone"
                    dataKey={series.key}
                    stroke={series.color}
                    strokeWidth={3}
                    name={series.name}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}