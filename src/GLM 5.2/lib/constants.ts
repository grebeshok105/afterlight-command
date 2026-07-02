import type {
  CrewSpecialization,
  IncidentType,
  PowerStatus,
  RiskLevel,
  HospitalStatus,
  WaterSupply,
  IncidentSeverity,
  IncidentStatus,
  CrewStatus,
  EquipmentLevel,
  ShelterStatus,
  ShipmentType,
  ShipmentStatus,
  ShipmentPriority,
  RequestCategory,
  RequestStatus,
} from "../types";

// ===== crisis score weights (per spec) =====
export const WEIGHTS = {
  risk: 30,
  power: 20,
  hospital: 15,
  water: 15,
  incidents: 10,
  shelter: 10,
} as const;

export const RISK_WEIGHT: Record<RiskLevel, number> = {
  low: 0.1,
  medium: 0.4,
  high: 0.75,
  critical: 1,
};

export const POWER_WEIGHT: Record<PowerStatus, number> = {
  online: 0,
  partial: 0.35,
  unstable: 0.6,
  offline: 1,
};

export const HOSPITAL_WEIGHT: Record<HospitalStatus, number> = {
  operational: 0,
  limited: 0.35,
  overloaded: 0.75,
  offline: 1,
};

export const WATER_WEIGHT: Record<WaterSupply, number> = {
  stable: 0,
  limited: 0.5,
  critical: 1,
};

// ===== specialization fit for incident type (0..1) =====
// higher = better suited. <0.5 triggers a specialization warning.
export const SPEC_FIT: Record<CrewSpecialization, Partial<Record<IncidentType, number>>> = {
  electrical: { infrastructure: 1, communication: 0.85, fire: 0.4 },
  medical: { medical: 1, security: 0.3 },
  rescue: { fire: 1, security: 0.5, medical: 0.5 },
  security: { security: 1, fire: 0.45 },
  logistics: { water: 0.8, infrastructure: 0.55, communication: 0.55 },
  engineering: { infrastructure: 1, water: 0.85, communication: 0.75, fire: 0.5 },
};

export function specFit(spec: CrewSpecialization, type: IncidentType): number {
  return SPEC_FIT[spec]?.[type] ?? 0.25;
}

// ===== labels (short + long) =====
export const POWER_LABEL: Record<PowerStatus, string> = {
  online: "Online",
  partial: "Partial",
  offline: "Offline",
  unstable: "Unstable",
};

export const RISK_LABEL: Record<RiskLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const HOSPITAL_LABEL: Record<HospitalStatus, string> = {
  operational: "Operational",
  limited: "Limited",
  overloaded: "Overloaded",
  offline: "Offline",
};

export const WATER_LABEL: Record<WaterSupply, string> = {
  stable: "Stable",
  limited: "Limited",
  critical: "Critical",
};

export const INCIDENT_TYPE_LABEL: Record<IncidentType, string> = {
  fire: "Fire",
  medical: "Medical",
  infrastructure: "Infrastructure",
  security: "Security",
  water: "Water",
  communication: "Communication",
};

export const SEVERITY_LABEL: Record<IncidentSeverity, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const INCIDENT_STATUS_LABEL: Record<IncidentStatus, string> = {
  new: "New",
  assigned: "Assigned",
  "in progress": "In Progress",
  blocked: "Blocked",
  resolved: "Resolved",
};

export const SPEC_LABEL: Record<CrewSpecialization, string> = {
  electrical: "Electrical",
  medical: "Medical",
  rescue: "Rescue",
  security: "Security",
  logistics: "Logistics",
  engineering: "Engineering",
};

export const CREW_STATUS_LABEL: Record<CrewStatus, string> = {
  available: "Available",
  assigned: "Assigned",
  resting: "Resting",
  blocked: "Blocked",
};

export const EQUIPMENT_LABEL: Record<EquipmentLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const SHELTER_STATUS_LABEL: Record<ShelterStatus, string> = {
  stable: "Stable",
  crowded: "Crowded",
  critical: "Critical",
  closed: "Closed",
};

export const SHIPMENT_TYPE_LABEL: Record<ShipmentType, string> = {
  food: "Food",
  water: "Water",
  fuel: "Fuel",
  medicine: "Medicine",
  batteries: "Batteries",
  blankets: "Blankets",
};

export const SHIPMENT_STATUS_LABEL: Record<ShipmentStatus, string> = {
  waiting: "Waiting",
  "in transit": "In Transit",
  delayed: "Delayed",
  delivered: "Delivered",
};

export const PRIORITY_LABEL: Record<ShipmentPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export const REQUEST_CATEGORY_LABEL: Record<RequestCategory, string> = {
  medical: "Medical",
  food: "Food",
  water: "Water",
  evacuation: "Evacuation",
  safety: "Safety",
  information: "Information",
};

export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = {
  unread: "Unread",
  acknowledged: "Acknowledged",
  assigned: "Assigned",
  resolved: "Resolved",
};

// ===== ordered lists for selects/filters =====
export const POWER_ORDER: PowerStatus[] = ["online", "partial", "unstable", "offline"];
export const RISK_ORDER: RiskLevel[] = ["low", "medium", "high", "critical"];
export const SEVERITY_ORDER: IncidentSeverity[] = ["low", "medium", "high", "critical"];
export const INCIDENT_STATUS_ORDER: IncidentStatus[] = [
  "new",
  "assigned",
  "in progress",
  "blocked",
  "resolved",
];
export const SPEC_ORDER: CrewSpecialization[] = [
  "electrical",
  "medical",
  "rescue",
  "security",
  "logistics",
  "engineering",
];
export const CREW_STATUS_ORDER: CrewStatus[] = ["available", "assigned", "resting", "blocked"];
export const SHELTER_STATUS_ORDER: ShelterStatus[] = ["stable", "crowded", "critical", "closed"];
export const SHIPMENT_TYPE_ORDER: ShipmentType[] = [
  "food",
  "water",
  "fuel",
  "medicine",
  "batteries",
  "blankets",
];
export const SHIPMENT_STATUS_ORDER: ShipmentStatus[] = [
  "waiting",
  "in transit",
  "delayed",
  "delivered",
];
export const PRIORITY_ORDER: ShipmentPriority[] = ["low", "medium", "high", "urgent"];
export const REQUEST_CATEGORY_ORDER: RequestCategory[] = [
  "medical",
  "food",
  "water",
  "evacuation",
  "safety",
  "information",
];
export const REQUEST_STATUS_ORDER: RequestStatus[] = [
  "unread",
  "acknowledged",
  "assigned",
  "resolved",
];

// severity numeric rank for sorting
export const SEVERITY_RANK: Record<IncidentSeverity, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};
export const PRIORITY_RANK: Record<ShipmentPriority, number> = {
  low: 1,
  medium: 2,
  high: 3,
  urgent: 4,
};
export const REQUEST_STATUS_RANK: Record<RequestStatus, number> = {
  unread: 1,
  acknowledged: 2,
  assigned: 3,
  resolved: 4,
};

// ===== color maps (Tailwind utility class strings using emergency accents) =====
export const POWER_COLOR: Record<PowerStatus, string> = {
  online: "text-green bg-green-soft",
  partial: "text-amber bg-amber-soft",
  unstable: "text-amber bg-amber-soft",
  offline: "text-red bg-red-soft",
};
export const RISK_COLOR: Record<RiskLevel, string> = {
  low: "text-green border-green/30",
  medium: "text-amber border-amber/30",
  high: "text-amber border-amber/50",
  critical: "text-red border-red/50",
};
export const HOSPITAL_COLOR: Record<HospitalStatus, string> = {
  operational: "text-green bg-green-soft",
  limited: "text-amber bg-amber-soft",
  overloaded: "text-amber bg-amber-soft",
  offline: "text-red bg-red-soft",
};
export const WATER_COLOR: Record<WaterSupply, string> = {
  stable: "text-green bg-green-soft",
  limited: "text-amber bg-amber-soft",
  critical: "text-red bg-red-soft",
};
export const INCIDENT_TYPE_COLOR: Record<IncidentType, string> = {
  fire: "text-red",
  medical: "text-green",
  infrastructure: "text-amber",
  security: "text-cyan",
  water: "text-cyan",
  communication: "text-amber",
};
export const SEVERITY_COLOR: Record<IncidentSeverity, string> = {
  low: "text-green bg-green-soft",
  medium: "text-amber bg-amber-soft",
  high: "text-amber bg-amber-soft",
  critical: "text-red bg-red-soft",
};
export const INCIDENT_STATUS_COLOR: Record<IncidentStatus, string> = {
  new: "text-red bg-red-soft",
  assigned: "text-cyan bg-cyan-soft",
  "in progress": "text-amber bg-amber-soft",
  blocked: "text-red bg-red-soft",
  resolved: "text-green bg-green-soft",
};
export const CREW_STATUS_COLOR: Record<CrewStatus, string> = {
  available: "text-green bg-green-soft",
  assigned: "text-amber bg-amber-soft",
  resting: "text-cyan bg-cyan-soft",
  blocked: "text-red bg-red-soft",
};
export const SPEC_COLOR: Record<CrewSpecialization, string> = {
  electrical: "text-amber bg-amber-soft",
  medical: "text-green bg-green-soft",
  rescue: "text-red bg-red-soft",
  security: "text-cyan bg-cyan-soft",
  logistics: "text-cyan bg-cyan-soft",
  engineering: "text-amber bg-amber-soft",
};
export const SHELTER_STATUS_COLOR: Record<ShelterStatus, string> = {
  stable: "text-green bg-green-soft",
  crowded: "text-amber bg-amber-soft",
  critical: "text-red bg-red-soft",
  closed: "text-red bg-red-soft",
};
export const SHIPMENT_STATUS_COLOR: Record<ShipmentStatus, string> = {
  waiting: "text-amber bg-amber-soft",
  "in transit": "text-cyan bg-cyan-soft",
  delayed: "text-red bg-red-soft",
  delivered: "text-green bg-green-soft",
};
export const SHIPMENT_PRIORITY_COLOR: Record<ShipmentPriority, string> = {
  low: "text-green bg-green-soft",
  medium: "text-cyan bg-cyan-soft",
  high: "text-amber bg-amber-soft",
  urgent: "text-red bg-red-soft",
};
export const SHIPMENT_PRIORITY_LABEL: Record<ShipmentPriority, string> = PRIORITY_LABEL;
export const REQUEST_STATUS_COLOR: Record<RequestStatus, string> = {
  unread: "text-red bg-red-soft",
  acknowledged: "text-cyan bg-cyan-soft",
  assigned: "text-amber bg-amber-soft",
  resolved: "text-green bg-green-soft",
};
