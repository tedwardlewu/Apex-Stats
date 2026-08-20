
import React, { useState } from "react";
import { useFilters } from "../contexts/FilterContext";
import * as api from "../services/api";
import { useMemeify } from "../contexts/MemeifyContext";

import { getDriverImage, getDriverImageStyle } from "../utils/driverImages";
import { getDriverBackgroundImage, getDriverBackgroundPosition, getDriverBackgroundSize } from "../utils/driverBackgrounds";

const TEAM_COLORS: Record<string, string> = {
  Mercedes: "#06B6D4",
  Ferrari: "#c92c2c",
  McLaren: "#F97316",
  "Red Bull Racing": "#1c46ce",
  Williams: "#104fb4",
  Cadillac: "#444749",
  "Aston Martin": "#10853b",
  Audi: "#771716",
  "Kick Sauber": "#39FF14",
  Sauber: "#39FF14",
  Alpine: "#2871cb",
  "Haas F1 Team": "#d1d1d1",
  "Racing Bulls": "#7594c2",
};


export function DriverDetailAnalysis({ driver }: { driver: any }) {
  const { selectedSeason } = useFilters();
  const [lastSeasonStats, setLastSeasonStats] = useState<any>(null);
  const [currentRank, setCurrentRank] = useState<number | null>(null);
  const [fieldSize, setFieldSize] = useState(0);
  const [teamShare, setTeamShare] = useState<number | null>(null);
  const [teammate, setTeammate] = useState<any>(null);
  const [leaderGap, setLeaderGap] = useState<number | null>(null);
  const { memeify } = useMemeify();

  function normalizeDriverName(name: string) {
    return name.toLowerCase().replace(/\bjr\.?\b/g, "").replace(/[^a-z0-9]/g, "");
  }

  React.useEffect(() => {
    const fetchLastSeason = async () => {
      const lastSeason = (parseInt(selectedSeason) - 1).toString();
      const [currentSeasonDrivers, lastSeasonDrivers] = await Promise.all([
        api.getDrivers({ season: selectedSeason }),
        api.getDrivers({ season: lastSeason }),
      ]);

      if (currentSeasonDrivers.success) {
        const sortedDrivers = [...currentSeasonDrivers.data].sort((left: any, right: any) => right.points - left.points || right.wins - left.wins || right.podiums - left.podiums || left.name.localeCompare(right.name));
        const currentIndex = sortedDrivers.findIndex((entry: any) => entry.name === driver.name);
        const teamDrivers = sortedDrivers.filter((entry: any) => entry.team === driver.team);
        const matchedTeammate = teamDrivers.find((entry: any) => entry.name !== driver.name) ?? null;
        const teamPoints = teamDrivers.reduce((sum: number, entry: any) => sum + entry.points, 0);
        const pointsLeader = sortedDrivers[0] ?? null;

        setCurrentRank(currentIndex >= 0 ? currentIndex + 1 : null);
        setFieldSize(sortedDrivers.length);
        setTeammate(matchedTeammate);
        setTeamShare(teamPoints > 0 ? Number(((driver.points / teamPoints) * 100).toFixed(1)) : null);
        setLeaderGap(pointsLeader ? Math.max(0, pointsLeader.points - driver.points) : null);
      }

      if (lastSeasonDrivers.success) {
        const targetKey = normalizeDriverName(driver.name);
        const last = lastSeasonDrivers.data.find((entry: any) => normalizeDriverName(entry.name) === targetKey) ?? null;
        setLastSeasonStats(last);
      }
    };
    fetchLastSeason();
  }, [driver.name, driver.points, driver.team, selectedSeason]);

  if (!driver) return <div className="p-8 text-center text-lg font-semibold">No data for this driver.</div>;

  const backgroundImage = encodeURI(getDriverBackgroundImage(driver.name, driver.image));
  const teamColor = TEAM_COLORS[driver.team] ?? '#64748b';
  const pointsDelta = lastSeasonStats ? driver.points - lastSeasonStats.points : null;
  const winsDelta = lastSeasonStats ? driver.wins - lastSeasonStats.wins : null;
  const podiumDelta = lastSeasonStats ? driver.podiums - lastSeasonStats.podiums : null;
  const teammateGap = teammate ? driver.points - teammate.points : null;
  const teammateGapLabel = teammateGap === null
    ? "No teammate comparison available"
    : teammateGap >= 0
      ? `${teammateGap} pts clear of ${teammate.name}`
      : `${Math.abs(teammateGap)} pts behind ${teammate.name}`;

  return (
    <div
      className="mx-auto w-full max-w-5xl overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      style={{
        background: `linear-gradient(135deg, ${teamColor}18 0%, rgba(255,255,255,0.98) 38%, rgba(248,250,252,0.96) 100%)`,
      }}
    >
      <div className="grid gap-0 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div
          className="relative flex min-h-[320px] items-end justify-start overflow-hidden bg-slate-100 p-6 dark:bg-slate-800"
          style={{
            backgroundImage: `linear-gradient(180deg, rgba(15,23,42,0.12) 0%, rgba(15,23,42,0.78) 100%), url('${backgroundImage}')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            filter: 'saturate(0.95) contrast(0.95) brightness(0.92)',
          }}
        >
          <div className="absolute left-6 top-6 rounded-full border border-white/20 bg-black/30 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white backdrop-blur-sm">
            {selectedSeason} analysis
          </div>
          <div className="relative z-10">
            <div
              className="mb-4 flex h-[108px] w-[108px] items-center justify-center rounded-full"
              style={{
                background: teamColor,
                boxShadow: `0 0 0 4px ${teamColor}55, 0 14px 40px rgba(15, 23, 42, 0.35)`,
              }}
            >
              <img
                src={getDriverImage(driver.name, driver.image, memeify)}
                alt={driver.name}
                className="h-24 w-24 rounded-full object-cover object-[center_-10%]"
                style={{
                  ...getDriverImageStyle(driver.name, memeify),
                  background: teamColor,
                }}
              />
            </div>
            <h2 className="text-3xl font-black text-white">{driver.name}</h2>
            <p className="mt-1 text-sm font-medium text-slate-200">{driver.team}</p>
            <p className="mt-3 max-w-[18rem] text-sm text-slate-200/90">
              Current-field read built from live standings, teammate context, and the previous stored season snapshot.
            </p>
          </div>
        </div>

        <div className="p-6 md:p-8">
          <div className="flex flex-wrap items-center gap-2">
            {currentRank ? (
              <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                P{currentRank} of {fieldSize}
              </span>
            ) : null}
            {teamShare !== null ? (
              <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {teamShare}% of team points
              </span>
            ) : null}
            <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {driver.wins} wins · {driver.podiums} podiums
            </span>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Current season</p>
              <p className="mt-2 text-3xl font-black text-slate-900 dark:text-white">{driver.points}</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">points in {selectedSeason}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Previous season</p>
              <p className="mt-2 text-3xl font-black text-slate-900 dark:text-white">{lastSeasonStats?.points ?? "-"}</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">stored {parseInt(selectedSeason, 10) - 1} points</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Season delta</p>
              <p className="mt-2 text-3xl font-black text-slate-900 dark:text-white">{pointsDelta === null ? "-" : `${pointsDelta > 0 ? "+" : ""}${pointsDelta}`}</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">points vs prior snapshot</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Leader gap</p>
              <p className="mt-2 text-3xl font-black text-slate-900 dark:text-white">{leaderGap ?? 0}</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">points to the season leader</p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
              <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Current read</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-200">
                <li>{currentRank ? `Running P${currentRank} in the ${selectedSeason} standings.` : "Standings position unavailable."}</li>
                <li>{teammateGapLabel}.</li>
                <li>{teamShare !== null ? `Delivers ${teamShare}% of ${driver.team}'s current points.` : `No current team-share read available.`}</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
              <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Season compare</h3>
              {lastSeasonStats ? (
                <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-200">
                  <li>{`${pointsDelta && pointsDelta > 0 ? "+" : ""}${pointsDelta ?? 0} points versus ${parseInt(selectedSeason, 10) - 1}.`}</li>
                  <li>{`${winsDelta && winsDelta > 0 ? "+" : ""}${winsDelta ?? 0} wins compared with last season.`}</li>
                  <li>{`${podiumDelta && podiumDelta > 0 ? "+" : ""}${podiumDelta ?? 0} podiums compared with last season.`}</li>
                </ul>
              ) : (
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">No matching previous-season driver snapshot is stored for comparison.</p>
              )}
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Nationality</p>
              <p className="mt-2 text-base font-semibold text-slate-900 dark:text-white">{driver.nationality}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Age</p>
              <p className="mt-2 text-base font-semibold text-slate-900 dark:text-white">{driver.age ?? "N/A"}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Championships</p>
              <p className="mt-2 text-base font-semibold text-slate-900 dark:text-white">{driver.championships}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
