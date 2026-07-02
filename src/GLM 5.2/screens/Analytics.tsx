import { useMemo } from "react";
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { useStore } from "../store/useStore";
import { withDistrictMetrics, cityCrisisScore, incidentTypeBreakdown, crewFatigueBuckets, districtRiskFactors } from "../lib/calculations";
import { SectionHeader, Meter } from "../components/primitives";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { INCIDENT_TYPE_LABEL, INCIDENT_TYPE_COLOR, RISK_LABEL } from "../lib/constants";
import { cn } from "@/lib/utils";
import { BarChart3, Users, AlertTriangle, Activity } from "lucide-react";

const PIE_COLORS: Record<string, string> = {
  fire: "var(--em-red)",
  medical: "var(--em-green)",
  infrastructure: "var(--em-amber)",
  security: "var(--em-cyan)",
  water: "#60a5fa",
  communication: "#a78bfa",
};

const FATIGUE_COLORS = ["var(--em-green)", "var(--em-amber)", "var(--em-red)"];

export default function Analytics() {
  const { districts, incidents, crews, shelters } = useStore();

  const dm = useMemo(() => withDistrictMetrics(districts, incidents, shelters), [districts, incidents, shelters]);
  const crisis = useMemo(() => cityCrisisScore(dm), [dm]);
  const typeBreak = useMemo(() => incidentTypeBreakdown(incidents), [incidents]);
  const fatigueBuckets = useMemo(() => {
    const buckets = crewFatigueBuckets(crews);
    return Object.entries(buckets).map(([label, count]) => ({ label, count }));
  }, [crews]);
  const riskFactors = useMemo(() => {
    const sortedDistricts = [...dm].sort((a, b) => b.crisisScore - a.crisisScore).slice(0, 5);
    return sortedDistricts.map((d) => {
      const factors = districtRiskFactors(d, incidents, shelters);
      return {
        districtId: d.id,
        districtName: d.name,
        riskLevel: d.riskLevel,
        factors: factors.map((f, idx) => ({
          key: idx,
          label: f.label,
          weight: f.value,
        })),
      };
    });
  }, [dm, incidents, shelters]);

  // district crisis scores for bar chart
  const crisisBars = useMemo(() =>
    [...dm].sort((a, b) => b.crisisScore - a.crisisScore).map((d) => ({
      name: d.name.length > 12 ? d.name.slice(0, 10) + "…" : d.name,
      crisis: Math.round(d.crisisScore),
      recovery: d.recoveryProgress,
    })),
  [dm]);

  return (
    <div className="space-y-4">
      <SectionHeader title="Analytics" subtitle={`City crisis index: ${Math.round(crisis)} / 100`} />

      <div className="grid gap-4 lg:grid-cols-2">
        {/* District crisis scores */}
        <Card className="py-4">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm"><BarChart3 className="size-4 text-cyan" /> District Crisis Scores</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={crisisBars} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} interval={0} angle={-25} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
                <Tooltip
                  contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                  cursor={{ fill: "var(--secondary)" }}
                />
                <Bar dataKey="crisis" name="Crisis" radius={[4, 4, 0, 0]} fill="var(--em-red)" />
                <Bar dataKey="recovery" name="Recovery %" radius={[4, 4, 0, 0]} fill="var(--em-green)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Incident type breakdown */}
        <Card className="py-4">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm"><AlertTriangle className="size-4 text-amber" /> Incident Types</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={typeBreak} dataKey="count" nameKey="type" cx="50%" cy="50%" outerRadius={80} label={(entry: any) => `${INCIDENT_TYPE_LABEL[entry.type as keyof typeof INCIDENT_TYPE_LABEL] ?? entry.type}: ${entry.count}`} labelLine={false} style={{ fontSize: 10 }}>
                  {typeBreak.map((entry, i) => (
                    <Cell key={i} fill={PIE_COLORS[entry.type] ?? "var(--em-cyan)"} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Crew fatigue distribution */}
        <Card className="py-4">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm"><Users className="size-4 text-cyan" /> Crew Fatigue Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={fatigueBuckets} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
                <YAxis tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
                <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} cursor={{ fill: "var(--secondary)" }} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {fatigueBuckets.map((_, i) => <Cell key={i} fill={FATIGUE_COLORS[i] ?? "var(--em-cyan)"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Risk factor breakdown */}
        <Card className="py-4">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm"><Activity className="size-4 text-amber" /> Risk Factors by District</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {riskFactors.slice(0, 5).map((d) => (
              <div key={d.districtId} className="space-y-1">
                <p className="text-xs font-medium">{d.districtName} <span className={cn("ml-1", d.riskLevel === "critical" ? "text-red" : d.riskLevel === "high" ? "text-amber" : "text-emmuted")}>· {RISK_LABEL[d.riskLevel]}</span></p>
                <div className="flex gap-1">
                  {d.factors.map((f) => (
                    <div key={f.key} className="flex-1 space-y-0.5">
                      <Meter value={f.weight} color={f.weight > 25 ? "red" : f.weight > 15 ? "amber" : "green"} />
                      <p className="text-[9px] text-emmuted">{f.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
