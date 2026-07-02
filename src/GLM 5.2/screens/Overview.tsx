import { useMemo } from "react";
import { useStore } from "../store/useStore";
import { withDistrictMetrics, generateAlerts, generateInsight, isOpenIncident, shelterPressurePct, cityCrisisScore } from "../lib/calculations";
import { StatCard, SectionHeader, RiskPill, PowerBadge, SeverityBadge, Meter, LiveDot } from "../components/primitives";
import { CityGrid } from "../components/CityGrid";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { timeAgo } from "../lib/format";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle, Users, Building2, Truck, Activity, Zap, Droplets,
  Flame, Clock, ArrowRight, Lightbulb, Radio, ShieldCheck,
} from "lucide-react";

export default function Overview() {
  const navigate = useNavigate();
  const { districts, incidents, crews, shelters, shipments, requests, timeline, setView, selectIncident, selectDistrict } = useStore();

  const dm = useMemo(() => withDistrictMetrics(districts, incidents, shelters), [districts, incidents, shelters]);
  const crisis = useMemo(() => cityCrisisScore(dm), [dm]);
  const alerts = useMemo(() => generateAlerts(dm, shelters, incidents, shipments), [dm, shelters, incidents, shipments]);
  const insight = useMemo(() => generateInsight(dm, shelters, incidents), [dm, shelters, incidents]);

  const openIncidents = incidents.filter((i) => isOpenIncident(i.status));
  const criticalIncidents = openIncidents.filter((i) => i.severity === "critical" || i.severity === "high");
  const availableCrews = crews.filter((c) => c.status === "available").length;
  const overloadedShelters = shelters.filter((s) => shelterPressurePct(s) > 90).length;
  const urgentShipments = shipments.filter((s) => s.priority === "urgent" && s.status !== "delivered").length;
  const unreadRequests = requests.filter((r) => r.status === "unread").length;
  const topPriority = dm[0];

  const topIncidents = [...openIncidents].sort((a, b) => {
    const rankDiff = (b.severity === "critical" ? 4 : b.severity === "high" ? 3 : b.severity === "medium" ? 2 : 1) - (a.severity === "critical" ? 4 : a.severity === "high" ? 3 : a.severity === "medium" ? 2 : 1);
    if (rankDiff !== 0) return rankDiff;
    return b.affectedPeople - a.affectedPeople;
  }).slice(0, 5);

  return (
    <div className="space-y-6">
      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        <StatCard icon={Activity} label="City Crisis" value={crisis.toFixed(1)} sub="/ 100" accent={crisis > 60 ? "red" : crisis > 35 ? "amber" : "green"} onClick={() => navigate("/analytics")} />
        <StatCard icon={AlertTriangle} label="Open Incidents" value={openIncidents.length} sub={`${criticalIncidents.length} critical/high`} accent={criticalIncidents.length > 0 ? "red" : "amber"} onClick={() => navigate("/incidents")} />
        <StatCard icon={Users} label="Crews Free" value={availableCrews} sub={`/ ${crews.length} total`} accent={availableCrews > crews.length * 0.3 ? "green" : "amber"} onClick={() => navigate("/crews")} />
        <StatCard icon={Building2} label="Overloaded" value={overloadedShelters} sub="shelters >90%" accent={overloadedShelters > 0 ? "red" : "green"} onClick={() => navigate("/shelters")} />
        <StatCard icon={Truck} label="Urgent Ship" value={urgentShipments} sub="in transit" accent={urgentShipments > 0 ? "amber" : "green"} onClick={() => navigate("/logistics")} />
        <StatCard icon={Radio} label="Unread Msgs" value={unreadRequests} sub="citizen requests" accent={unreadRequests > 0 ? "red" : "green"} onClick={() => navigate("/inbox")} />
        <StatCard icon={Zap} label="Avg Recovery" value={`${Math.round(dm.reduce((a, d) => a + d.recoveryProgress, 0) / dm.length)}%`} sub="city-wide" accent="cyan" onClick={() => navigate("/map")} />
      </div>

      {/* Priority insight banner */}
      {insight && (
        <Card className="border-amber/40 cmd-glow-amber">
          <CardContent className="flex items-start gap-3 py-4">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg text-amber bg-amber-soft">
              <Lightbulb className="size-5" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber">Priority Insight</p>
              <p className="mt-1 text-sm leading-relaxed">{insight}</p>
            </div>
            <Button variant="outline" size="sm" className="shrink-0" onClick={() => { selectDistrict(topPriority?.id ?? null); navigate("/map"); }}>
              Focus <ArrowRight className="ml-1 size-3.5" />
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: City grid + top priority district */}
        <div className="space-y-4 lg:col-span-2">
          <SectionHeader title="City Grid" subtitle="District status at a glance" action={
            <Button variant="ghost" size="sm" onClick={() => navigate("/map")}>Full map <ArrowRight className="ml-1 size-3.5" /></Button>
          } />
          <CityGrid />

          {/* Top priority district detail */}
          {topPriority && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Highest Priority: {topPriority.name}</span>
                  <RiskPill level={topPriority.riskLevel} />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  <div className="space-y-1">
                    <p className="text-xs text-emmuted">Crisis Score</p>
                    <p className={cn("text-xl font-bold tabular-nums", topPriority.crisisScore > 60 ? "text-red" : topPriority.crisisScore > 35 ? "text-amber" : "text-green")}>{topPriority.crisisScore.toFixed(1)}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-emmuted">Open Incidents</p>
                    <p className="text-xl font-bold tabular-nums">{topPriority.openIncidentsCount}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-emmuted">Shelter Load</p>
                    <p className="text-xl font-bold tabular-nums">{Math.round(topPriority.shelterCapacityUsedPct)}%</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-emmuted">Recovery</p>
                    <p className="text-xl font-bold tabular-nums">{Math.round(topPriority.recoveryProgress)}%</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <PowerBadge status={topPriority.powerStatus} />
                  <span className="text-xs text-emmuted">Pop. {topPriority.population.toLocaleString()}</span>
                  <Button variant="outline" size="sm" className="ml-auto" onClick={() => { selectDistrict(topPriority.id); navigate("/map"); }}>
                    Manage <ArrowRight className="ml-1 size-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Critical incidents + alerts + timeline */}
        <div className="space-y-4">
          <SectionHeader title="Top Incidents" />
          <div className="space-y-2">
            {topIncidents.length === 0 && (
              <Card><CardContent className="py-6 text-center text-sm text-emmuted">No open incidents 🎉</CardContent></Card>
            )}
            {topIncidents.map((inc) => {
              const d = districts.find((x) => x.id === inc.districtId);
              return (
                <Card key={inc.id} className="cursor-pointer py-3 transition-shadow hover:shadow-md" onClick={() => { selectIncident(inc.id); navigate("/incidents"); }}>
                  <CardContent className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium leading-snug">{inc.title}</p>
                      <SeverityBadge severity={inc.severity} />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-emmuted">
                      <span>{d?.name ?? inc.districtId}</span>
                      <span>·</span>
                      <Clock className="size-3" />
                      <span>{timeAgo(inc.reportedAt)}</span>
                      <span>·</span>
                      <Users className="size-3" />
                      <span>{inc.affectedPeople}</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Alerts */}
          {alerts.length > 0 && (
            <>
              <SectionHeader title="System Alerts" subtitle={`${alerts.length} active`} />
              <div className="space-y-2">
                {alerts.slice(0, 4).map((a, i) => (
                  <div key={i} className={cn("flex items-start gap-2 rounded-lg border p-3 text-sm", a.level === "critical" ? "border-red/40 bg-red-soft text-red" : a.level === "warning" ? "border-amber/40 bg-amber-soft text-amber" : "border-cyan/30 bg-cyan-soft text-cyan")}>
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                    <p className={cn("flex-1 leading-snug", a.level === "critical" ? "font-semibold" : "")}>{a.message}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Live timeline */}
          <SectionHeader title="Live Feed" action={<span className="flex items-center gap-1.5 text-xs text-emmuted"><LiveDot color="green" /> live</span>} />
          <Card className="cmd-scroll max-h-80 overflow-y-auto">
            <CardContent className="space-y-2 py-3">
              {timeline.slice(0, 12).map((ev) => (
                <div key={ev.id} className="flex items-start gap-2 text-xs">
                  <span className={cn("mt-1 size-1.5 shrink-0 rounded-full", ev.tone === "red" ? "bg-current text-red" : ev.tone === "amber" ? "bg-current text-amber" : ev.tone === "green" ? "bg-current text-green" : "bg-current text-cyan")} />
                  <span className="text-emmuted">{timeAgo(ev.at)}</span>
                  <span className="flex-1 leading-snug">{ev.text}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
