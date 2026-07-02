import type {
  District,
  Incident,
  Shelter,
  Crew,
  CitizenRequest,
  Shipment,
  RiskLevel,
  PowerStatus,
  HospitalStatus,
  WaterSupply,
  IncidentStatus,
  CrewSpecialization,
  IncidentType,
} from "../types";
import {
  WEIGHTS,
  RISK_WEIGHT,
  POWER_WEIGHT,
  HOSPITAL_WEIGHT,
  WATER_WEIGHT,
  SEVERITY_RANK,
  specFit,
} from "./constants";

export type DistrictWithMetrics = District & {
  crisisScore: number;
  openIncidents: number;
  shelterPressurePct: number;
  recoveryPriority: number; // higher = should be recovered sooner
  shelterCount: number;
};

/** Open incident = not resolved. */
export function isOpenIncident(s: IncidentStatus): boolean {
  return s !== "resolved";
}

/** Aggregate shelter pressure for a district (avg occupancy across its shelters). */
export function districtShelterPressure(
  districtId: string,
  shelters: Shelter[],
): { pct: number; count: number } {
  const ds = shelters.filter((s) => s.districtId === districtId && s.status !== "closed");
  if (ds.length === 0) return { pct: 0, count: 0 };
  const avg = ds.reduce((a, s) => a + (s.occupants / s.capacity) * 100, 0) / ds.length;
  return { pct: avg, count: ds.length };
}

/** Open incidents count for a district. */
export function districtOpenIncidents(districtId: string, incidents: Incident[]): number {
  return incidents.filter((i) => i.districtId === districtId && isOpenIncident(i.status)).length;
}

/**
 * crisis score (0..100)
 * risk*30 + power*20 + hospital*15 + water*15 + openIncidents*10 + shelterPressure*10
 * openIncidents factor: scaled so 6+ incidents = full contribution.
 * shelterPressure factor: full contribution when avg occupancy >= 90%.
 */
export function crisisScore(
  district: District,
  allIncidents: Incident[],
  allShelters: Shelter[],
): number {
  const openInc = districtOpenIncidents(district.id, allIncidents);
  const { pct: pressure } = districtShelterPressure(district.id, allShelters);

  const incidentsFactor = Math.min(1, openInc / 6);
  const shelterFactor = Math.min(1, pressure / 90);

  const score =
    RISK_WEIGHT[district.riskLevel] * WEIGHTS.risk +
    POWER_WEIGHT[district.powerStatus] * WEIGHTS.power +
    HOSPITAL_WEIGHT[district.hospitalStatus] * WEIGHTS.hospital +
    WATER_WEIGHT[district.waterSupply] * WEIGHTS.water +
    incidentsFactor * WEIGHTS.incidents +
    shelterFactor * WEIGHTS.shelter;

  return Math.round(score * 10) / 10;
}

/** Recovery priority — high crisis + low recovery = high priority. */
export function recoveryPriority(
  district: District,
  allIncidents: Incident[],
  allShelters: Shelter[],
): number {
  const cs = crisisScore(district, allIncidents, allShelters);
  const rp = district.recoveryProgress;
  // normalized: crisis weighted heavily, recovery progress subtracts.
  return Math.round((cs * 0.7 + (100 - rp) * 0.3) * 10) / 10;
}

/** Attach all derived metrics to districts. */
export function withDistrictMetrics(
  districts: District[],
  incidents: Incident[],
  shelters: Shelter[],
): DistrictWithMetrics[] {
  return districts.map((d) => {
    const openInc = districtOpenIncidents(d.id, incidents);
    const { pct, count } = districtShelterPressure(d.id, shelters);
    return {
      ...d,
      crisisScore: crisisScore(d, incidents, shelters),
      openIncidents: openInc,
      shelterPressurePct: Math.round(pct),
      recoveryPriority: recoveryPriority(d, incidents, shelters),
      shelterCount: count,
    };
  });
}

export function cityCrisisScore(districts: DistrictWithMetrics[]): number {
  if (districts.length === 0) return 0;
  const total = districts.reduce((a, d) => a + d.crisisScore * d.population, 0);
  const pop = districts.reduce((a, d) => a + d.population, 0);
  return Math.round((total / pop) * 10) / 10;
}

// ===== shelter helpers =====
export function shelterPressurePct(s: Shelter): number {
  return (s.occupants / s.capacity) * 100;
}

export type ShelterPressureLevel = "stable" | "crowded" | "critical" | "over";
export function shelterPressureLevel(s: Shelter): ShelterPressureLevel {
  const p = shelterPressurePct(s);
  if (p > 100) return "over";
  if (p > 90) return "critical";
  if (p >= 70) return "crowded";
  return "stable";
}

/** Recompute a shelter's status from occupancy. (closed is sticky.) */
export function deriveShelterStatus(s: Shelter): Shelter["status"] {
  if (s.status === "closed") return "closed";
  const lvl = shelterPressureLevel(s);
  if (lvl === "over" || lvl === "critical") return "critical";
  if (lvl === "crowded") return "crowded";
  return "stable";
}

// ===== resource shortage =====
export type ResourceLevel = "ok" | "low" | "critical";
export function resourceLevel(pct: number): ResourceLevel {
  if (pct < 10) return "critical";
  if (pct < 25) return "low";
  return "ok";
}

/** Shelter-level shortages. */
export function shelterShortages(s: Shelter): { key: string; pct: number; level: ResourceLevel }[] {
  return [
    { key: "food", pct: s.foodLevel, level: resourceLevel(s.foodLevel) },
    { key: "water", pct: s.waterLevel, level: resourceLevel(s.waterLevel) },
    { key: "medicine", pct: s.medicalSupplies, level: resourceLevel(s.medicalSupplies) },
    { key: "fuel", pct: s.generatorFuel, level: resourceLevel(s.generatorFuel) },
  ];
}

// ===== crew helpers =====
export function isCrewFree(c: Crew): boolean {
  return c.status === "available" || c.status === "resting";
}

export type AssignmentWarning = {
  type: "specialization" | "fatigue" | "busy" | "blocked";
  message: string;
};

export function assignmentWarnings(crew: Crew, incident: Incident): AssignmentWarning[] {
  const w: AssignmentWarning[] = [];
  if (crew.status === "blocked") {
    w.push({
      type: "blocked",
      message: `${crew.name} is blocked and cannot be assigned.`,
    });
  }
  if (crew.status === "assigned" && crew.currentTask !== incident.id) {
    w.push({
      type: "busy",
      message: `${crew.name} is already assigned to another task. Reassigning requires confirmation.`,
    });
  }
  const fit = specFit(crew.specialization, incident.type);
  if (fit < 0.5) {
    w.push({
      type: "specialization",
      message: `${crew.specialization} crew is a poor fit for a ${incident.type} incident (fit ${(fit * 100) | 0}%).`,
    });
  }
  if (crew.fatigue > 80) {
    w.push({
      type: "fatigue",
      message: `${crew.name} fatigue is critical (${crew.fatigue}%). Performance degraded.`,
    });
  }
  return w;
}

export function recommendedCrews(
  incident: Incident,
  crews: Crew[],
): { crew: Crew; fit: number; warnings: AssignmentWarning[] }[] {
  return crews
    .map((c) => ({
      crew: c,
      fit: specFit(c.specialization, incident.type),
      warnings: assignmentWarnings(c, incident),
    }))
    .filter((x) => x.crew.status !== "blocked")
    .sort((a, b) => {
      // available first, then fit, then lower fatigue
      const aFree = isCrewFree(a.crew) ? 0 : 1;
      const bFree = isCrewFree(b.crew) ? 0 : 1;
      if (aFree !== bFree) return aFree - bFree;
      if (b.fit !== a.fit) return b.fit - a.fit;
      return a.crew.fatigue - b.crew.fatigue;
    });
}

// ===== shipments =====
export function isActiveShipment(status: Shipment["status"]): boolean {
  return status !== "delivered";
}

// ===== analytics helpers =====
export function incidentTypeBreakdown(incidents: Incident[]) {
  const map = new Map<IncidentType, number>();
  for (const i of incidents) map.set(i.type, (map.get(i.type) ?? 0) + 1);
  return [...map.entries()].map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count);
}

export function crewFatigueBuckets(crews: Crew[]) {
  const buckets = { "0-30": 0, "31-60": 0, "61-80": 0, "81-100": 0 } as Record<string, number>;
  for (const c of crews) {
    if (c.fatigue <= 30) buckets["0-30"]++;
    else if (c.fatigue <= 60) buckets["31-60"]++;
    else if (c.fatigue <= 80) buckets["61-80"]++;
    else buckets["81-100"]++;
  }
  return buckets;
}

// ===== risk factor radar (per district) =====
export function districtRiskFactors(
  d: District,
  incidents: Incident[],
  shelters: Shelter[],
): { label: string; value: number }[] {
  const openInc = districtOpenIncidents(d.id, incidents);
  const { pct } = districtShelterPressure(d.id, shelters);
  return [
    { label: "Risk", value: RISK_WEIGHT[d.riskLevel] * 100 },
    { label: "Power", value: POWER_WEIGHT[d.powerStatus] * 100 },
    { label: "Hospital", value: HOSPITAL_WEIGHT[d.hospitalStatus] * 100 },
    { label: "Water", value: WATER_WEIGHT[d.waterSupply] * 100 },
    { label: "Incidents", value: Math.min(100, (openInc / 6) * 100) },
    { label: "Shelter", value: Math.min(100, (pct / 90) * 100) },
  ];
}

// ===== auto insight generation =====
export function generateInsight(
  districts: DistrictWithMetrics[],
  shelters: Shelter[],
  incidents: Incident[],
): string {
  if (districts.length === 0) return "No district data available.";
  const sorted = [...districts].sort((a, b) => b.crisisScore - a.crisisScore);
  const top = sorted[0];
  const reasons: string[] = [];
  if (top.shelterPressurePct > 90) reasons.push("overloaded shelters");
  if (top.hospitalStatus === "offline" || top.hospitalStatus === "overloaded")
    reasons.push(`${top.hospitalStatus} hospital support`);
  if (top.powerStatus === "offline") reasons.push("offline power grid");
  if (top.waterSupply === "critical") reasons.push("critical water supply");
  if (top.openIncidents >= 4) reasons.push(`${top.openIncidents} unresolved incidents`);
  if (reasons.length === 0) reasons.push(`elevated crisis score (${top.crisisScore})`);

  // secondary pressure
  const overloadedShelters = shelters.filter((s) => shelterPressurePct(s) > 90).length;
  const tail = overloadedShelters > 0
    ? ` ${overloadedShelters} shelter${overloadedShelters > 1 ? "s" : ""} operating above 90% capacity across the city.`
    : "";

  return `${top.name} is now the highest priority district due to ${reasons.join(", ")}.${tail} Recovery progress sits at ${top.recoveryProgress}%.`;
}

// ===== latest alerts =====
export type Alert = {
  id: string;
  level: "critical" | "warning" | "info";
  message: string;
  at: number;
};

export function generateAlerts(
  districts: DistrictWithMetrics[],
  shelters: Shelter[],
  incidents: Incident[],
  shipments: Shipment[],
): Alert[] {
  const alerts: Alert[] = [];
  let n = 0;

  for (const d of districts) {
    if (d.crisisScore >= 75) {
      alerts.push({
        id: `a-${n++}`,
        level: "critical",
        message: `${d.name} crisis score ${d.crisisScore} — immediate intervention required.`,
        at: d.lastUpdated,
      });
    }
  }
  for (const s of shelters) {
    const p = shelterPressurePct(s);
    if (p > 100) {
      alerts.push({
        id: `a-${n++}`,
        level: "critical",
        message: `${s.name} is over capacity (${Math.round(p)}%).`,
        at: Date.now(),
      });
    } else if (p > 90) {
      alerts.push({
        id: `a-${n++}`,
        level: "warning",
        message: `${s.name} at ${Math.round(p)}% capacity.`,
        at: Date.now(),
      });
    }
    for (const sh of shelterShortages(s)) {
      if (sh.level === "critical") {
        alerts.push({
          id: `a-${n++}`,
          level: "critical",
          message: `${s.name} ${sh.key} supply critical (${sh.pct}%).`,
          at: Date.now(),
        });
      } else if (sh.level === "low") {
        alerts.push({
          id: `a-${n++}`,
          level: "warning",
          message: `${s.name} ${sh.key} supply low (${sh.pct}%).`,
          at: Date.now(),
        });
      }
    }
  }
  for (const i of incidents) {
    if (i.status === "new" && i.severity === "critical") {
      alerts.push({
        id: `a-${n++}`,
        level: "critical",
        message: `Unassigned critical incident: ${i.title}.`,
        at: i.reportedAt,
      });
    }
  }
  for (const sh of shipments) {
    if (sh.status === "delayed" && sh.priority === "urgent") {
      alerts.push({
        id: `a-${n++}`,
        level: "critical",
        message: `Urgent shipment ${sh.id} to ${sh.destinationDistrictId} delayed.`,
        at: Date.now(),
      });
    } else if (sh.status === "delayed") {
      alerts.push({
        id: `a-${n++}`,
        level: "warning",
        message: `Shipment ${sh.id} delayed in transit.`,
        at: Date.now(),
      });
    }
  }
  return alerts.sort((a, b) => b.at - a.at).slice(0, 12);
}

// ===== sort helpers =====
export function sortBySeverity(a: Incident, b: Incident): number {
  return SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
}
