import { useState, useEffect } from "react";
import { DriverCard } from "./DriverCard";
import { DriverDetailAnalysis } from "./DriverDetailAnalysis";
import { DriverQualitiesGrid } from "./DriverQualitiesGrid";
import * as api from "../services/api";
import { useFilters } from "../contexts/FilterContext";

interface Driver {
  id: number;
  name: string;
  number: number;
  team: string;
  nationality: string;
  points: number;
  wins: number;
  podiums: number;
  championships: number;
  image: string;
}

export function AnalyticsDriversSection() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [loading, setLoading] = useState(true);
  const { searchQuery, selectedTeam, selectedSeason } = useFilters();

  useEffect(() => {
    async function fetchDrivers() {
      setLoading(true);
      const driversResponse = await api.getDrivers({
        search: searchQuery,
        team: selectedTeam,
        season: selectedSeason,
      });

      if (driversResponse.success) {
        setDrivers(driversResponse.data);
      }
      setLoading(false);
    }
    fetchDrivers();
  }, [searchQuery, selectedTeam, selectedSeason]);

  const handleDriverClick = (driver: Driver) => {
    setSelectedDriver(driver);
    setShowDetail(true);
  };

  const handleCloseDetail = () => {
    setShowDetail(false);
    setSelectedDriver(null);
  };

  const sortedDrivers = [...drivers].sort((a, b) => b.points - a.points);
  const pointsLeader = sortedDrivers[0] ?? null;
  const runnerUp = sortedDrivers[1] ?? null;
  const closestFight = sortedDrivers.slice(0, -1).reduce<{ left: Driver; right: Driver; gap: number } | null>((closest, currentDriver, index) => {
    const nextDriver = sortedDrivers[index + 1];

    if (!nextDriver) {
      return closest;
    }

    const gap = Math.abs(currentDriver.points - nextDriver.points);

    if (!closest || gap < closest.gap) {
      return { left: currentDriver, right: nextDriver, gap };
    }

    return closest;
  }, null);
  const podiumBenchmark = [...sortedDrivers].sort((a, b) => b.podiums - a.podiums || b.points - a.points)[0] ?? null;

  return (
    <div className="mb-8">
      <div className="mb-6 rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="rounded-[20px] border border-slate-200/70 bg-gradient-to-br from-slate-50 via-white to-slate-100/90 p-5 dark:border-slate-700/70 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/90">
          <div className="flex items-center gap-2 mb-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Driver Analysis</h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
            Click a driver to view current and past season performance, team context, and a current-form read built from the latest standings and tracked race data.
          </p>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Standings leader</p>
              <p className="mt-2 text-lg font-bold text-slate-900 dark:text-slate-100">{pointsLeader?.name ?? "No data"}</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{pointsLeader ? `${pointsLeader.points} pts · ${pointsLeader.wins} wins` : "Current standings unavailable"}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Closest fight</p>
              <p className="mt-2 text-lg font-bold text-slate-900 dark:text-slate-100">{closestFight ? `${closestFight.left.name} vs ${closestFight.right.name}` : "No data"}</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{closestFight ? `${closestFight.gap} pts between adjacent positions` : "Need at least two drivers in view"}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Podium benchmark</p>
              <p className="mt-2 text-lg font-bold text-slate-900 dark:text-slate-100">{podiumBenchmark?.name ?? "No data"}</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{podiumBenchmark ? `${podiumBenchmark.podiums} podiums · ${podiumBenchmark.points} pts` : "No podium data available"}</p>
            </div>
          </div>
        </div>
        <div className="mb-5">
          <DriverQualitiesGrid />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {sortedDrivers.map((driver, index) => (
            <DriverCard
              key={driver.id}
              driver={driver}
              rank={index + 1}
              onSelect={() => handleDriverClick(driver)}
              showTeam={true}
              disableHoverAnimation={true}
            />
          ))}
        </div>
      </div>
      {selectedDriver && showDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={handleCloseDetail}
        >
          <div
            className="relative w-full max-w-xl mx-auto"
            onClick={e => e.stopPropagation()}
            tabIndex={-1}
          >
            <DriverDetailAnalysis driver={selectedDriver} />
          </div>
        </div>
      )}
    </div>
  );
}
