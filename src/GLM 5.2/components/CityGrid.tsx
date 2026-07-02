import { useStore } from "../store/useStore";
import { withDistrictMetrics, shelterPressurePct } from "../lib/calculations";
import { RISK_LABEL } from "../lib/constants";
import { cn } from "@/lib/utils";
import { PowerBadge, RiskBadge } from "./primitives";
import { Zap, Droplet, HeartPulse, Flame } from "lucide-react";
import type { DistrictWithMetrics } from "../lib/calculations";

function riskBg(score: number): string {
  if (score >= 70) return "bg-red-soft border-red/40";
  if (score >= 45) return "bg-amber-soft border-amber/40";
  if (score >= 20) return "bg-cyan-soft border-cyan/30";
  return "bg-green-soft border-green/30";
}

function riskText(score: number): string {
  if (score >= 70) return "text-red";
  if (score >= 45) return "text-amber";
  if (score >= 20) return "text-cyan";
  return "text-green";
}

export function CityGrid({
  onSelect,
  selectedId,
  compact,
}: {
  onSelect?: (id: string) => void;
  selectedId?: string | null;
  compact?: boolean;
}) {
  const districts = useStore((s) => s.districts);
  const incidents = useStore((s) => s.incidents);
  const shelters = useStore((s) => s.shelters);
  const selectDistrict = useStore((s) => s.selectDistrict);

  const dm: DistrictWithMetrics[] = withDistrictMetrics(districts, incidents, shelters);
  const sorted = [...dm].sort((a, b) => b.crisisScore - a.crisisScore);

  return (
    <div className={cn("grid gap-2.5", compact ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2 lg:grid-cols-4")}>
      {sorted.map((d) => {
        const isSelected = selectedId === d.id;
        const distShelters = shelters.filter((s) => s.districtId === d.id);
        const avgPressure = distShelters.length > 0
          ? Math.round(distShelters.reduce((a, s) => a + shelterPressurePct(s), 0) / distShelters.length)
          : 0;
        const distIncidents = incidents.filter((i) => i.districtId === d.id && i.status !== "resolved").length;

        return (
          <button
            key={d.id}
            onClick={() => { selectDistrict(d.id); onSelect?.(d.id); }}
            className={cn(
              "relative text-left p-3 rounded-xl border transition-all hover:scale-[1.02] hover:shadow-lg",
              riskBg(d.crisisScore),
              isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-background",
            )}
          >
            {/* crisis score badge */}
            <div className="flex items-start justify-between mb-2">
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate text-foreground">{d.name}</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">
                  pop {d.population.toLocaleString()}
                </div>
              </div>
              <div className={cn("text-2xl font-bold tabular-nums leading-none", riskText(d.crisisScore))}>
                {d.crisisScore}
              </div>
            </div>

            {/* status row */}
            <div className="flex items-center gap-1.5 flex-wrap mb-2">
              <PowerBadge status={d.powerStatus} size="sm" />
              <RiskBadge level={d.riskLevel} size="sm" />
            </div>

            {/* mini metrics */}
            <div className="grid grid-cols-4 gap-1 text-center">
              <div className="flex flex-col items-center">
                <Zap className={cn("w-3 h-3 mb-0.5", d.powerStatus === "offline" ? "text-red" : d.powerStatus === "partial" ? "text-amber" : "text-green")} />
                <span className="text-[9px] text-muted-foreground">PWR</span>
              </div>
              <div className="flex flex-col items-center">
                <Droplet className={cn("w-3 h-3 mb-0.5", d.waterSupply === "critical" ? "text-red" : d.waterSupply === "limited" ? "text-amber" : "text-green")} />
                <span className="text-[9px] text-muted-foreground">H2O</span>
              </div>
              <div className="flex flex-col items-center">
                <HeartPulse className={cn("w-3 h-3 mb-0.5", d.hospitalStatus === "offline" ? "text-red" : d.hospitalStatus === "overloaded" ? "text-amber" : "text-green")} />
                <span className="text-[9px] text-muted-foreground">MED</span>
              </div>
              <div className="flex flex-col items-center">
                <Flame className={cn("w-3 h-3 mb-0.5", distIncidents > 0 ? "text-amber" : "text-green")} />
                <span className="text-[9px] text-muted-foreground">{distIncidents}</span>
              </div>
            </div>

            {/* shelter pressure bar */}
            {distShelters.length > 0 && (
              <div className="mt-2">
                <div className="flex items-center justify-between text-[9px] text-muted-foreground mb-0.5">
                  <span>Shelter load</span>
                  <span className="tabular-nums">{avgPressure}%</span>
                </div>
                <div className="h-1 rounded-full bg-muted overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      avgPressure > 90 ? "bg-red" : avgPressure > 75 ? "bg-amber" : "bg-green",
                    )}
                    style={{ width: `${avgPressure}%` }}
                  />
                </div>
              </div>
            )}

            {d.priority && (
              <div className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 text-[8px] font-bold uppercase rounded-full bg-primary text-primary-foreground">
                Priority
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
