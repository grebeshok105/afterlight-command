import { useMemo, useState } from "react";
import { useStore } from "../store/useStore";
import { isCrewFree, recommendedCrews } from "../lib/calculations";
import { CrewStatusBadge, SpecBadge, Meter, SectionHeader, EmptyState } from "../components/primitives";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { SPEC_ORDER, SPEC_LABEL, CREW_STATUS_ORDER, CREW_STATUS_LABEL } from "../lib/constants";
import type { CrewSpecialization, CrewStatus } from "../types";
import { Users, Search, Coffee, AlertTriangle, Wrench, TrendingUp } from "lucide-react";

export default function Crews() {
  const { crews, districts, incidents, globalSearch, restCrew, openAssignIncident, selectIncident } = useStore();

  const [filterSpec, setFilterSpec] = useState<CrewSpecialization | "all">("all");
  const [filterStatus, setFilterStatus] = useState<CrewStatus | "all">("all");

  const filtered = useMemo(() => {
    return crews
      .filter((c) => filterSpec === "all" || c.specialization === filterSpec)
      .filter((c) => filterStatus === "all" || c.status === filterStatus)
      .filter((c) => {
        if (!globalSearch) return true;
        const q = globalSearch.toLowerCase();
        return c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const aFree = isCrewFree(a) ? 0 : 1;
        const bFree = isCrewFree(b) ? 0 : 1;
        if (aFree !== bFree) return aFree - bFree;
        return a.fatigue - b.fatigue;
      });
  }, [crews, filterSpec, filterStatus, globalSearch]);

  const available = crews.filter((c) => c.status === "available").length;
  const assigned = crews.filter((c) => c.status === "assigned").length;
  const exhausted = crews.filter((c) => c.fatigue > 70).length;

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Crews"
        subtitle={`${available} available · ${assigned} assigned · ${exhausted} exhausted`}
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Select value={filterSpec} onValueChange={(v) => setFilterSpec(v as CrewSpecialization | "all")}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Specialization" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All specializations</SelectItem>
            {SPEC_ORDER.map((s) => <SelectItem key={s} value={s}>{SPEC_LABEL[s]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v as CrewStatus | "all")}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {CREW_STATUS_ORDER.map((s) => <SelectItem key={s} value={s}>{CREW_STATUS_LABEL[s]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 && <EmptyState icon={Search} title="No crews match" subtitle="Adjust filters" />}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((c) => {
          const district = districts.find((d) => d.id === c.districtId);
          const task = c.currentTask ? incidents.find((i) => i.id === c.currentTask) : null;
          const isExhausted = c.fatigue > 70;
          const isBlocked = c.status === "blocked";

          return (
            <Card key={c.id} className={cn("py-4", isExhausted && "cmd-glow-amber", isBlocked && "cmd-glow-red")}>
              <CardContent className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-semibold">{c.name}</p>
                    <p className="text-xs text-emmuted">{district?.name ?? "Unassigned"}</p>
                  </div>
                  <CrewStatusBadge status={c.status} />
                </div>

                <div className="flex items-center gap-2">
                  <SpecBadge spec={c.specialization} />
                  <span className="text-xs text-emmuted">Equip: {c.equipmentLevel}</span>
                </div>

                {/* Fatigue meter */}
                <Meter
                  value={c.fatigue}
                  color={c.fatigue > 70 ? "red" : c.fatigue > 40 ? "amber" : "green"}
                  label="Fatigue"
                />

                {/* Success rate */}
                <div className="flex items-center gap-2 text-xs">
                  <TrendingUp className="size-3 text-green" />
                  <span className="text-emmuted">Success rate:</span>
                  <span className="font-medium tabular-nums">{c.successRate}%</span>
                </div>

                {/* Current task */}
                {task && (
                  <div className="rounded-lg border p-2">
                    <p className="text-xs text-emmuted">Current task</p>
                    <p className="text-sm font-medium leading-snug">{task.title}</p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2">
                  {c.status === "assigned" && task && (
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => { selectIncident(task.id); openAssignIncident(task.id); }}>
                      Reassign
                    </Button>
                  )}
                  {(c.status === "available" || c.status === "resting") && (
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => restCrew(c.id)} disabled={c.fatigue < 20}>
                      <Coffee className="mr-1 size-3.5" /> Rest
                    </Button>
                  )}
                  {c.status === "assigned" && (
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => restCrew(c.id)}>
                      <Coffee className="mr-1 size-3.5" /> Rest
                    </Button>
                  )}
                  {isExhausted && c.status !== "resting" && (
                    <span className="flex items-center gap-1 text-xs text-amber"><AlertTriangle className="size-3" /> Exhausted</span>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
