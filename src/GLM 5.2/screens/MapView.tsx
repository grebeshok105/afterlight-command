import { useMemo } from "react";
import { useStore } from "../store/useStore";
import { withDistrictMetrics, isOpenIncident, shelterPressurePct } from "../lib/calculations";
import { CityGrid } from "../components/CityGrid";
import { StatCard, SectionHeader, RiskPill, PowerBadge, HospitalBadge, WaterBadge, Meter } from "../components/primitives";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Flame, Droplets, Building2, Users, Thermometer, Truck, ArrowRight } from "lucide-react";

export default function MapView() {
  const { districts, incidents, shelters, shipments, crews, selectedDistrictId, selectDistrict, openDispatchResources, advanceTime } = useStore();

  const dm = useMemo(() => withDistrictMetrics(districts, incidents, shelters), [districts, incidents, shelters]);
  const selected = dm.find((d) => d.id === selectedDistrictId) ?? dm[0];

  const selIncidents = incidents.filter((i) => i.districtId === selected?.id && isOpenIncident(i.status));
  const selShelters = shelters.filter((s) => s.districtId === selected?.id);
  const selCrews = crews.filter((c) => c.districtId === selected?.id);
  const selShipments = shipments.filter((s) => s.destinationDistrictId === selected?.id && s.status !== "delivered");

  if (!selected) return <div className="py-16 text-center text-emmuted">No district data.</div>;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="City Map"
        subtitle="Click a district to inspect and manage"
        action={
          <Button variant="outline" size="sm" onClick={advanceTime}>Advance Time +10m</Button>
        }
      />

      <CityGrid />

      {/* Selected district detail */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-1">
          <Card className="cmd-glow-amber">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{selected.name}</span>
                <RiskPill level={selected.riskLevel} />
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <StatCard icon={Activity} label="Crisis" value={selected.crisisScore.toFixed(1)} accent={selected.crisisScore > 60 ? "red" : "amber"} className="py-3" />
                <StatCard icon={Flame} label="Incidents" value={selIncidents.length} accent={selIncidents.length > 0 ? "red" : "green"} className="py-3" />
                <StatCard icon={Users} label="Population" value={selected.population.toLocaleString()} accent="cyan" className="py-3" />
                <StatCard icon={Building2} label="Shelters" value={selShelters.length} accent="amber" className="py-3" />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between"><span className="text-xs text-emmuted">Power</span><PowerBadge status={selected.powerStatus} /></div>
                <div className="flex items-center justify-between"><span className="text-xs text-emmuted">Hospital</span><HospitalBadge status={selected.hospitalStatus} /></div>
                <div className="flex items-center justify-between"><span className="text-xs text-emmuted">Water</span><WaterBadge supply={selected.waterSupply} /></div>
                <div className="flex items-center justify-between"><span className="text-xs text-emmuted">Temperature</span><span className="text-sm font-medium">{selected.temperature}°C</span></div>
              </div>

              <Meter value={selected.recoveryProgress} color={selected.recoveryProgress > 60 ? "green" : selected.recoveryProgress > 30 ? "amber" : "red"} label="Recovery Progress" />
              <Meter value={selected.resourceScore} color={selected.resourceScore > 60 ? "green" : selected.resourceScore > 30 ? "amber" : "red"} label="Resource Score" />

              <Button className="w-full" onClick={() => openDispatchResources(true)}>
                <Truck className="mr-2 size-4" /> Dispatch Resources
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* District tabs content */}
        <div className="space-y-4 lg:col-span-2">
          {/* Incidents in district */}
          <div>
            <SectionHeader title="Active Incidents" subtitle={`${selIncidents.length} open`} />
            {selIncidents.length === 0 ? (
              <Card><CardContent className="py-6 text-center text-sm text-emmuted">No active incidents</CardContent></Card>
            ) : (
              <div className="space-y-2">
                {selIncidents.sort((a, b) => b.affectedPeople - a.affectedPeople).map((inc) => (
                  <Card key={inc.id} className="py-3">
                    <CardContent className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium">{inc.title}</p>
                        <p className="text-xs text-emmuted">{inc.affectedPeople} affected · {inc.estimatedTime}m est.</p>
                      </div>
                      <span className={cn("rounded-md px-2 py-0.5 text-xs font-bold uppercase", inc.severity === "critical" ? "text-red bg-red-soft" : inc.severity === "high" ? "text-amber bg-amber-soft" : "text-cyan bg-cyan-soft")}>{inc.severity}</span>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Shelters in district */}
          <div>
            <SectionHeader title="Shelters" subtitle={`${selShelters.length} facilities`} />
            {selShelters.length === 0 ? (
              <Card><CardContent className="py-6 text-center text-sm text-emmuted">No shelters in this district</CardContent></Card>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {selShelters.map((sh) => {
                  const pct = shelterPressurePct(sh);
                  return (
                    <Card key={sh.id} className="py-3">
                      <CardContent className="space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium">{sh.name}</p>
                          <span className={cn("text-xs font-bold tabular-nums", pct > 90 ? "text-red" : pct > 75 ? "text-amber" : "text-green")}>{sh.occupants}/{sh.capacity}</span>
                        </div>
                        <Meter value={sh.foodLevel} color={sh.foodLevel > 40 ? "green" : sh.foodLevel > 20 ? "amber" : "red"} label="Food" />
                        <Meter value={sh.waterLevel} color={sh.waterLevel > 40 ? "green" : sh.waterLevel > 20 ? "amber" : "red"} label="Water" />
                        <Meter value={sh.generatorFuel} color={sh.generatorFuel > 30 ? "green" : sh.generatorFuel > 15 ? "amber" : "red"} label="Fuel" />
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* Crews + Shipments */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <SectionHeader title="Crews On-Site" subtitle={`${selCrews.length}`} />
              {selCrews.length === 0 ? (
                <Card><CardContent className="py-4 text-center text-sm text-emmuted">No crews deployed</CardContent></Card>
              ) : (
                <div className="space-y-1.5">
                  {selCrews.map((c) => (
                    <div key={c.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                      <span>{c.name}</span>
                      <span className={cn("text-xs", c.status === "available" ? "text-green" : c.status === "assigned" ? "text-amber" : c.status === "resting" ? "text-cyan" : "text-red")}>{c.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <SectionHeader title="Inbound Shipments" subtitle={`${selShipments.length}`} />
              {selShipments.length === 0 ? (
                <Card><CardContent className="py-4 text-center text-sm text-emmuted">No incoming shipments</CardContent></Card>
              ) : (
                <div className="space-y-1.5">
                  {selShipments.map((s) => (
                    <div key={s.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                      <span className="capitalize">{s.type} ×{s.amount}</span>
                      <span className={cn("text-xs", s.status === "delayed" ? "text-red" : s.status === "in transit" ? "text-cyan" : "text-amber")}>{s.status} · {s.eta}m</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { Activity } from "lucide-react";
