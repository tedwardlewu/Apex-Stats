import { Tabs, TabsList, TabsTrigger, TabsContent } from "./ui/tabs";
import { Activity, LayoutGrid, BarChart3, Trophy, GitCompare, Newspaper, CalendarDays, Flag } from "lucide-react";

interface TabNavigationProps {
  value: string;
  onValueChange: (value: string) => void;
  children: {
    overview: React.ReactNode;
    analytics: React.ReactNode;
    standings: React.ReactNode;
    predictions: React.ReactNode;
    results: React.ReactNode;
    compare: React.ReactNode;
    news: React.ReactNode;
    calendar: React.ReactNode;
  };
}

export function TabNavigation({ value, onValueChange, children }: TabNavigationProps) {
  const tabs = [
    { key: "overview", label: "Overview", icon: LayoutGrid },
    { key: "standings", label: "Standings", icon: Trophy },
    { key: "results", label: "Results", icon: Flag },
    { key: "analytics", label: "Analytics", icon: BarChart3 },
    { key: "predictions", label: "Predictions", icon: Activity },
    { key: "calendar", label: "Calendar", icon: CalendarDays },
    { key: "news", label: "News", icon: Newspaper },
    { key: "compare", label: "Compare", icon: GitCompare },
  ] as const;

  return (
    <Tabs value={value} onValueChange={onValueChange} className="w-full">
      <div>
        <div className="mb-6 border-b border-slate-200 dark:border-slate-800">
          <TabsList className="grid h-auto w-full grid-cols-2 bg-transparent p-0 md:grid-cols-4 xl:grid-cols-8">
          {tabs.map(({ key, label, icon: Icon }) => (
            <TabsTrigger
              key={key}
              value={key}
              className="group relative min-h-11 rounded-none border-0 px-2 py-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 data-[state=active]:bg-transparent data-[state=active]:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100 dark:data-[state=active]:text-white"
            >
              <span className="absolute inset-x-2 bottom-0 h-0.5 bg-transparent transition-colors group-data-[state=active]:bg-red-600 dark:group-data-[state=active]:bg-red-500" />
              <span className="flex size-6 shrink-0 items-center justify-center text-slate-500 transition-colors group-data-[state=active]:text-red-600 dark:text-slate-400 dark:group-data-[state=active]:text-red-400">
                <Icon className="size-3.5" />
              </span>
              <span className="text-[13px] font-medium tracking-[0.01em]">{label}</span>
            </TabsTrigger>
          ))}
          </TabsList>
        </div>
        <TabsContent value="overview">
          {children.overview}
        </TabsContent>
        <TabsContent value="standings">
          {children.standings}
        </TabsContent>
        <TabsContent value="analytics">
          {children.analytics}
        </TabsContent>
        <TabsContent value="results">
          {children.results}
        </TabsContent>
        <TabsContent value="predictions">
          {children.predictions}
        </TabsContent>
        <TabsContent value="news">
          {children.news}
        </TabsContent>
        <TabsContent value="compare">
          {children.compare}
        </TabsContent>
        <TabsContent value="calendar">
          {children.calendar}
        </TabsContent>
      </div>
    </Tabs>
  );
}
