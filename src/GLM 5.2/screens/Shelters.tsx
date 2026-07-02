import { useMemo, useState } from "react";
import { useStore } from "../store/useStore";
import { shelterPressurePct, shelterShortages, deriveShelterStatus } from "../lib/calculations";
import { ShelterStatusBadge, ResourceMeter, Meter, SectionHeader, EmptyState } from "../components/primitives";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { SHELTER_STATUS_ORDER, SHELTER_STATUS_LABEL } from "../lib/constants";
import type { ShelterStatus } from "../types";
import { Home, Search, Edit, Truck, AlertTriangle, Users } from "lucide-react";

export default function Shelters() {
  const {
    shelters, districts, globalSearch,
    openEditShelter, shelterEvacuate, shelterAddFuel, shelterSendShipment,
  } = useStore();

  const [filterStatus, setFilterStatus] = useState<ShelterStatus | "all">("all");
  const [filterDistrict, setFilterDistrict] = useState<string | "all">("all");

  const filtered = useMemo(() => {
    return shelters
      .filter((s) => filterStatus === "all" || s.status === filterStatus)
      .filter((s) => filterDistrict === "all" || s.districtId === filterDistrict)
      .filter((s) => {
        if (!globalSearch) return true;
        const q = globalSearch.toLowerCase();
        return s.name.toLowerCase().includes(q);
      })
      .sort((a, b) => shelterPressurePct(b) - shelterPressurePct(a));
  }, [shelters, filterStatus, filterDistrict, globalSearch]);

  const critical = shelters.filter((s) => s.status === "critical").length;
  const crowded = shelters.filter((s) => s.status === "crowded").length;
  const totalOccupants = shelters.reduce((a, s) => a + s.occupants, 0);

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Shelters"
        subtitle={`${totalOccupants.toLocaleString()} occupants · ${critical} critical · ${crowded} crowded`}
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v as ShelterStatus | "all")}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {SHELTER_STATUS_ORDER.map((s) => <SelectItem key={s} value={s}>{SHELTER_STATUS_LABEL[s]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterDistrict} onValueChange={(v) => setFilterDistrict(v)}>
          <SelectTrigger className="w-[180px]"><SelectValue placeholder="District" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All districts</SelectItem>
            {districts.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 && <EmptyState icon={Search} title="No shelters match" subtitle="Adjust filters" />}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((sh) => {
          const district = districts.find((d) => d.id === sh.districtId);
          const pct = shelterPressurePct(sh);
          const shortages = shelterShortages(sh);
          const isCritical = sh.status === "critical";

          return (
            <Card key={sh.id} className={cn("py-4", isCritical && "cmd-glow-red", pct > 90 && "cmd-glow-amber")}>
              <CardContent className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-semibold">{sh.name}</p>
                    <p className="text-xs text-emmuted">{district?.name}</p>
                  </div>
                  <ShelterStatusBadge status={sh.status} />
                </div>

                {/* Occupancy */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1 text-emmuted"><Users className="size-3" /> Occupancy</span>
                    <span className={cn("font-bold tabular-nums", pct > 90 ? "text-red" : pct > 75 ? "text-amber" : "text-green")}>
                      {sh.occupants} / {sh.capacity}
                    </span>
                  </div>
                  <Meter value={pct} color={pct > 90 ? "red" : pct > 75 ? "amber" : "green"} />
                </div>

                {/* Resource levels */}
                <div className="space-y-2">
                  <ResourceMeter value={sh.foodLevel} label="Food" />
                  <ResourceMeter value={sh.waterLevel} label="Water" />
                  <ResourceMeter value={sh.medicalSupplies} label="Medical" />
                  <ResourceMeter value={sh.generatorFuel} label="Generator Fuel" />
                </div>

                {/* Shortage warnings */}
                {shortages.some((s) => s.level !== "ok") && (
                  <div className="flex flex-wrap gap-1">
                    {shortages.filter((s) => s.level !== "ok").map((s) => (
                      <span key={s.key} className={cn("flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium", s.level === "critical" ? "text-red bg-red-soft" : "text-amber bg-amber-soft")}>
                        <AlertTriangle className="size-2.5" /> {s.key} {s.level}
                      </span>
                    ))}
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => openEditShelter(sh.id)}>
                    <Edit className="mr-1 size-3" /> Edit
                  </Button>
                  {pct > 75 && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        const amount = Math.min(20, Math.floor(sh.occupants * 0.15));
                        if (amount > 0) shelterEvacuate(sh.id, amount);
                      }}
                    >
                      Evacuate
                    </Button>
                  )}
                  {sh.generatorFuel < 20 && (
                    <Button size="sm" variant="outline" onClick={() => shelterAddFuel(sh.id, 25)}>+Fuel</Button>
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
