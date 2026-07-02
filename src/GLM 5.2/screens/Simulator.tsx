import { useMemo } from "react";
import { useStore, SCENARIOS } from "../store/useStore";
import { withDistrictMetrics, cityCrisisScore } from "../lib/calculations";
import { SectionHeader, StatCard } from "../components/primitives";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { FlaskConical, Zap, Users, CheckCircle2, Move, TrendingUp, Play, RotateCcw, Target } from "lucide-react";

const SCENARIO_ICONS: Record<string, typeof Zap> = {
  "send-3-fuel": Zap,
  "rest-exhausted": Users,
  "resolve-low": CheckCircle2,
  "move-100": Move,
  "boost-recovery": TrendingUp,
};

export default function Simulator() {
  const {
    districts, incidents, crews, shelters,
    activeScenarioId, scenarioTargetDistrictId, scenarioPreview,
    selectScenario, setScenarioTarget, applyScenario, resetPreview,
  } = useStore();

  const dm = useMemo(() => withDistrictMetrics(districts, incidents, shelters), [districts, incidents, shelters]);
  const crisis = useMemo(() => cityCrisisScore(dm), [dm]);
  const availableCrews = crews.filter((c) => c.status === "available" || c.status === "resting").length;
  const openIncidents = incidents.filter((i) => i.status !== "resolved").length;
  const overloadedShelters = shelters.filter((s) => (s.occupants / s.capacity) * 100 > 90).length;

  const proj = scenarioPreview?.projected;
  const needsTarget = SCENARIOS.find((s) => s.id === activeScenarioId)?.needsTarget;

  const delta = (current: number | null, projected: number | null): { val: string; positive: boolean } | null => {
    if (current == null || projected == null) return null;
    const diff = projected - current;
    return { val: `${diff > 0 ? "+" : ""}${Math.round(diff * 10) / 10}`, positive: diff <= 0 }; // lower is better for crisis/incidents
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Scenario Simulator"
        subtitle="Preview city-wide interventions before applying them"
        action={activeScenarioId && <Button size="sm" variant="ghost" onClick={resetPreview}><RotateCcw className="mr-1 size-4" /> Reset</Button>}
      />

      {/* Current state */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard icon={FlaskConical} label="Crisis Index" value={Math.round(crisis)} sub="lower is better" accent={crisis > 60 ? "red" : crisis > 40 ? "amber" : "green"} />
        <StatCard icon={Users} label="Available Crews" value={availableCrews} accent="cyan" />
        <StatCard icon={Target} label="Open Incidents" value={openIncidents} accent="amber" />
        <StatCard icon={Move} label="Overloaded Shelters" value={overloadedShelters} accent={overloadedShelters > 0 ? "red" : "green"} />
        <StatCard icon={TrendingUp} label="Avg Recovery" value={`${Math.round(dm.reduce((a, d) => a + d.recoveryProgress, 0) / dm.length)}%`} accent="green" />
      </div>

      {/* Scenario cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SCENARIOS.map((sc) => {
          const Icon = SCENARIO_ICONS[sc.id] ?? FlaskConical;
          const isActive = activeScenarioId === sc.id;
          return (
            <Card
              key={sc.id}
              className={cn("cursor-pointer gap-3 py-4 transition-all", isActive ? "cmd-glow-amber border-amber/40" : "hover:border-amber/20")}
              onClick={() => selectScenario(isActive ? null : sc.id)}
            >
              <CardContent className="flex items-start gap-3">
                <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", isActive ? "text-amber bg-amber-soft" : "text-emmuted bg-secondary")}>
                  <Icon className="size-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold">{sc.label}</p>
                  <p className="text-xs text-emmuted">{sc.description}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Target selector for scenarios that need it */}
      {needsTarget && (
        <Card className="py-3">
          <CardContent className="flex items-center gap-3">
            <Target className="size-4 text-amber" />
            <span className="text-sm font-medium">Target district:</span>
            <Select value={scenarioTargetDistrictId ?? ""} onValueChange={(v) => setScenarioTarget(v || null)}>
              <SelectTrigger className="w-[220px]"><SelectValue placeholder="Auto: highest-risk" /></SelectTrigger>
              <SelectContent>
                {[...dm].sort((a, b) => b.crisisScore - a.crisisScore).map((d) => (
                  <SelectItem key={d.id} value={d.id}>{d.name} (crisis {Math.round(d.crisisScore)})</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-xs text-emmuted">Leave empty to auto-target the highest-risk district.</span>
          </CardContent>
        </Card>
      )}

      {/* Preview */}
      {activeScenarioId && scenarioPreview && (
        <Card className={cn("gap-3 py-4", "border-amber/30")}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FlaskConical className="size-4 text-amber" />
              Projected Impact
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed text-emmuted">{scenarioPreview.text}</p>

            {/* Projected metrics comparison */}
            {proj && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <ProjStat label="Crisis Index" current={Math.round(crisis)} projected={proj.cityCrisis ?? 0} lowerBetter />
                <ProjStat label="Available Crews" current={availableCrews} projected={proj.availableCrews ?? 0} />
                <ProjStat label="Open Incidents" current={openIncidents} projected={proj.openIncidents ?? 0} lowerBetter />
                <ProjStat label="Overloaded Shelters" current={overloadedShelters} projected={proj.overloadedShelters ?? 0} lowerBetter />
                <ProjStat label="Avg Recovery" current={Math.round(dm.reduce((a, d) => a + d.recoveryProgress, 0) / dm.length)} projected={proj.avgRecovery ?? 0} suffix="%" />
              </div>
            )}

            <div className="flex items-center gap-2">
              <Button onClick={applyScenario}>
                <Play className="mr-1 size-4" /> Apply Scenario
              </Button>
              <Button variant="ghost" onClick={() => selectScenario(null)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ProjStat({ label, current, projected, lowerBetter = false, suffix = "" }: { label: string; current: number; projected: number; lowerBetter?: boolean; suffix?: string }) {
  const diff = projected - current;
  const isBetter = lowerBetter ? diff <= 0 : diff >= 0;
  return (
    <div className="rounded-lg border border-border bg-secondary/50 p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-emmuted">{label}</p>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="text-2xl font-bold tabular-nums">{projected}{suffix}</span>
        {diff !== 0 && (
          <span className={cn("text-xs font-medium", isBetter ? "text-green" : "text-red")}>
            {diff > 0 ? "+" : ""}{diff}{suffix}
          </span>
        )}
      </div>
      <p className="text-xs text-emmuted">from {current}{suffix}</p>
    </div>
  );
}
