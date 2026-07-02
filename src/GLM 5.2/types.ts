// ===== Afterlight Command — domain types =====

export type PowerStatus = "online" | "partial" | "offline" | "unstable";
export type RiskLevel = "low" | "medium" | "high" | "critical";
export type HospitalStatus = "operational" | "limited" | "overloaded" | "offline";
export type WaterSupply = "stable" | "limited" | "critical";

export type IncidentType =
  | "fire"
  | "medical"
  | "infrastructure"
  | "security"
  | "water"
  | "communication";
export type IncidentSeverity = "low" | "medium" | "high" | "critical";
export type IncidentStatus = "new" | "assigned" | "in progress" | "blocked" | "resolved";

export type CrewSpecialization =
  | "electrical"
  | "medical"
  | "rescue"
  | "security"
  | "logistics"
  | "engineering";
export type CrewStatus = "available" | "assigned" | "resting" | "blocked";
export type EquipmentLevel = "low" | "medium" | "high";

export type ShelterStatus = "stable" | "crowded" | "critical" | "closed";

export type ShipmentType = "food" | "water" | "fuel" | "medicine" | "batteries" | "blankets";
export type ShipmentStatus = "waiting" | "in transit" | "delayed" | "delivered";
export type ShipmentPriority = "low" | "medium" | "high" | "urgent";

export type RequestCategory =
  | "medical"
  | "food"
  | "water"
  | "evacuation"
  | "safety"
  | "information";
export type RequestStatus = "unread" | "acknowledged" | "assigned" | "resolved";

export interface District {
  id: string;
  name: string;
  population: number;
  powerStatus: PowerStatus;
  riskLevel: RiskLevel;
  hospitalStatus: HospitalStatus;
  waterSupply: WaterSupply;
  temperature: number; // celsius
  openIncidentsCount: number; // snapshot, recomputed
  shelterCapacityUsedPct: number; // computed avg over district shelters
  resourceScore: number; // 0..100
  recoveryProgress: number; // 0..100
  lastUpdated: number; // epoch ms
  priority?: boolean; // user-flagged
}

export interface Incident {
  id: string;
  title: string;
  districtId: string;
  severity: IncidentSeverity;
  type: IncidentType;
  status: IncidentStatus;
  reportedAt: number;
  affectedPeople: number;
  assignedCrewId: string | null;
  estimatedTime: number; // minutes
  notes: string;
  history: { status: IncidentStatus; at: number; note?: string }[];
}

export interface Crew {
  id: string;
  name: string;
  specialization: CrewSpecialization;
  status: CrewStatus;
  districtId: string;
  fatigue: number; // 0..100
  successRate: number; // %
  currentTask: string | null; // incident id or null
  equipmentLevel: EquipmentLevel;
}

export interface Shelter {
  id: string;
  name: string;
  districtId: string;
  capacity: number;
  occupants: number;
  foodLevel: number; // %
  waterLevel: number; // %
  medicalSupplies: number; // %
  generatorFuel: number; // %
  status: ShelterStatus; // computed
}

export interface Shipment {
  id: string;
  type: ShipmentType;
  amount: number;
  origin: string;
  destinationDistrictId: string;
  destinationShelterId?: string;
  status: ShipmentStatus;
  priority: ShipmentPriority;
  eta: number; // minutes
  assignedCrewId: string | null;
}

export interface CitizenRequest {
  id: string;
  districtId: string;
  category: RequestCategory;
  message: string;
  urgency: number; // 1..5
  status: RequestStatus;
  createdAt: number;
  assignedCrewId?: string | null;
}

export interface TimelineEvent {
  id: string;
  at: number;
  kind: "incident" | "crew" | "shelter" | "shipment" | "request" | "district" | "system";
  text: string;
  tone: "red" | "amber" | "green" | "cyan";
}

export interface Toast {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "error" | "warning" | "info";
}
